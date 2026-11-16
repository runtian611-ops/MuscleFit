# MuscleFit 技术架构设计（v0.1）

> **文件路径**：`D:\DS_WorkArea\fit_muscle_trainer\docs\02_architecture.md`
>
> 关联：`01_project_prd.md`（选型）、`muscle_knowledge_base.md`（数据）、`action_library.md`（动作）、`03_api.md`（契约）

---

## 1. 文档信息

| 项 | 内容 |
|---|---|
| 版本 | v0.1 |
| 日期 | 2026-11-16 |
| 状态 | 待评审（阶段 5 按此实现） |
| 目标 | 用最小依赖跑通「图谱 → 动作 → 计划 → 播报」闭环 |

---

## 2. 总体架构

```mermaid
flowchart LR
    subgraph Client[uniapp 客户端]
        P1[肌肉图谱页] --> P2[动作详情页]
        P3[计划页] --> P4[播报器]
    end
    subgraph Server[Node.js 22 + Express]
        R[REST 路由层] --> S1[知识库服务]
        R --> S2[计划服务]
        R --> S3[AI 服务]
        R --> S4[TTS 服务]
        S2 --> S5[计划校验器]
    end
    Client -->|HTTPS JSON| R
    S3 -->|HTTPS| D[DeepSeek API]
    S1 --> J[shared/*.json]
    S4 --> A[assets/audio 缓存]
```

**分层原则**：客户端不持有任何密钥；AI 只在服务端调用；动作与肌肉数据单一来源放在 `src/shared`，前后端共用。

---

## 3. 目录结构

```
fit_muscle_trainer/
├─ docs/                      # 全部文档（md）
├─ assets/                    # 素材源文件（图谱 svg、配图、语音）
│  ├─ muscles/                # 肌肉图谱 SVG（正/背视图）
│  ├─ actions/                # 动作示意图 SVG
│  └─ audio/                  # TTS 预生成缓存（git 忽略）
└─ src/
   ├─ shared/                 # 前后端共享数据（唯一数据源）
   │  ├─ muscles.json
   │  ├─ actions.json
   │  └─ schema/              # JSON Schema（计划、档案）
   ├─ server/                 # Express 后端
   │  ├─ app.js               # 入口
   │  ├─ config.js            # 环境变量集中读取
   │  ├─ routes/              # 路由：muscles / actions / plan / tts / user
   │  ├─ services/            # plan / ai / tts / kb / user
   │  ├─ middleware/          # 校验、错误处理、限流
   │  ├─ utils/               # 日志、缓存、文本处理
   │  ├─ data/                # 运行时落盘（档案、计划，git 忽略）
   │  └─ .env.example
   └─ client/                 # uniapp（Vue3 + Vite）
      ├─ pages/               # 页面（见 PRD §6.2）
      ├─ components/
      ├─ api/                 # 请求封装
      ├─ store/               # 轻量状态（uni storage）
      ├─ static/              # 运行时静态资源（由 assets 同步）
      ├─ pages.json
      └─ manifest.json
```

### 3.1 素材双目录策略

- **源文件**在 `assets/`：便于统一管理、版本化、后续替换。
- **运行副本**在 `src/client/static/` 与 `src/server/public/`：小程序要求静态资源必须在项目内，且只能相对路径引用。
- 同步方式：一个 `scripts/sync-assets.mjs`（约 30 行，只用 `fs.cp`），`npm run assets` 执行，不引入构建插件。

---

## 4. 模块职责

### 4.1 服务端

| 模块 | 职责 | 关键点 |
|---|---|---|
| `routes/` | 路由定义与参数绑定 | 不含业务逻辑，统一走 middleware 校验 |
| `services/kb` | 读取 `shared/*.json`，内存缓存（首次加载后常驻） | 数据量小，无需数据库 |
| `services/plan` | 组装提示词 → 调 AI → 校验 → 落盘 → 返回 | 校验失败自动降级模板 |
| `services/ai` | DeepSeek 客户端封装 | 支持 `AI_MOCK=1` 走本地规则，**无 Key 也能开发** |
| `services/tts` | 文本清洗 → 合成 → 缓存 mp3 | 按 `hash(text+voice+speed)` 命名 |
| `services/user` | 档案读写（JSON 文件） | 单机版，后续换账号体系 |
| `middleware/` | 入参校验、错误封装、限流 | 错误码统一见 API 文档 |

### 4.2 客户端

| 模块 | 职责 |
|---|---|
| `pages/index` | SVG 图谱渲染、热区点击、正背切换 |
| `pages/muscle/detail` | 肌肉卡片 + 动作/拉伸分组入口 |
| `pages/action/detail` | 动作详情 + 播报按钮 |
| `pages/plan/*` | 向导、生成中状态、计划展示、单日/单动作替换 |
| `api/` | 统一请求封装（超时、错误提示、baseURL 按环境切换） |
| `store/` | 用户档案与最近计划缓存（`uni.setStorageSync`） |

---

## 5. 关键数据流

### 5.1 查动作

```
点击热区(muscleId) → GET /api/v1/muscles/:id → 肌肉详情
                   → GET /api/v1/actions?muscleId=..&equipment=..
                   → 列表 → 点击 → GET /api/v1/actions/:id
```

### 5.2 生成计划

```
档案表单 → POST /api/v1/plan/generate
   → 服务端：读取动作库 → 组装提示词 → DeepSeek（或 Mock）
   → 计划校验器（ID 存在性/器械匹配/禁忌冲突/训练量上限）
   → 通过：落盘 + 返回；不通过：重试 1 次 → 仍失败则规则模板兜底
   → 响应 meta.fallback 标记来源
```

### 5.3 语音播报

```
动作详情 → 前端判断本地缓存 → 无则 GET /api/v1/tts?actionId=..&voice=female
   → 服务端清洗文本（60–90 字）→ 查音频缓存 → 命中直接返回 URL
   → 未命中：合成 mp3 落 assets/audio → 返回 URL
   → 客户端 innerAudioContext 播放
```

---

## 6. 关键技术决策

| 决策 | 选择 | 理由 | 代价 |
|---|---|---|---|
| HTTP 框架 | Express 5（或 4，按依赖稳定性定） | 路由简单、生态成熟、团队熟悉 | 无内置校验，需手写 middleware |
| 数据存储 | JSON 文件 + 内存缓存 | 单机、零运维、数据 < 1 MB | 并发写入需串行化（加简单队列） |
| 共享数据 | `src/shared` 单一来源 | 前后端字段不会漂移 | 客户端需打包时复制 |
| AI 调用 | 服务端代理 + 校验器 | Key 安全、可控降级 | 多一跳延迟 |
| 兜底策略 | 规则模板（按目标/天数/器械生成） | 无 Key、限流、超时都能出结果 | 个性化程度下降 |
| 图谱 | SVG 静态资源 + 热区映射 JSON | 体积小、可点击、易改色 | 需设计素材 |
| TTS | 服务端预生成 mp3 缓存 | 小程序无原生 TTS，复用省调用 | 首次合成有延迟 |

---

## 7. 运行环境

| 项 | 值 |
|---|---|
| Node | ≥ 20（本机 v22.15.0） |
| 包管理 | npm（本机无 pnpm） |
| 后端端口 | 3000 |
| 前端 H5 预览 | Vite 5173 |
| 环境变量 | 见 `.env.example` |

```bash
# 后端开发（含 Mock 模式）
cd src/server && npm install && npm run dev

# 前端 H5 预览
cd src/client && npm install && npm run dev:h5
```

**Mock 模式**：`AI_MOCK=1` 时 `services/ai` 走本地规则引擎，返回结构与真实响应完全一致，便于在拿到 API Key 前完成全部联调（见 API 文档 §9）。

---

## 8. 非功能设计

| 方面 | 方案 |
|---|---|
| 性能 | 知识库首次加载入内存；静态 JSON 开 gzip；图谱 SVG < 120 KB |
| 限流 | 每 IP 每分钟 20 次；AI 接口每分钟 5 次 |
| 日志 | 单行 JSON 输出到 stdout，含 requestId、耗时、错误码 |
| 配置 | `.env` 只读一次，缺失关键变量时启动即报错（Mock 模式除外） |
| 离线 | 客户端缓存肌肉/动作数据，断网可看图谱与动作；计划需联网 |
| 可观测 | `/api/v1/health` 返回版本、Mock 状态、AI 连通性 |

---

## 9. 安全设计

1. **密钥不出服务端**：DeepSeek Key 只存在 `.env`，前端无任何 API Key。
2. **入参校验**：所有请求体走 schema 校验，拒绝未知字段。
3. **文件路径安全**：TTS 文件名由内容 hash 生成，不接受用户输入拼接路径。
4. **限流与超时**：AI 调用 20 秒超时，超时走兜底；防止雪崩。
5. **内容安全**：计划生成后强制插入免责声明与安全提示，用户不可关闭。
6. **依赖最小化**：不引入 ORM、状态管理大库、UI 全家桶；后端依赖控制在 5 个以内。

---

## 10. 部署拓扑（阶段 9 再执行）

| 形态 | 方案 | 前置条件 |
|---|---|---|
| 本地开发 | Node + Vite | 无 |
| H5 预览 | 后端同机，静态托管 | 无 |
| 微信小程序 | 上传代码包，后端需 HTTPS 域名 | AppID + 域名备案 |
| Android / iOS | HBuilderX 云打包 | HBuilderX + 证书 / Apple 账号 |

> 当前阶段只保证「本地 + H5 预览」可跑；上架相关依赖见 PRD §8。

---

## 11. 演进路线

| 版本 | 演进点 |
|---|---|
| v0.1 | JSON 存储、单用户、规则兜底 |
| v0.2 | 动作图、拉伸动作扩充、本地训练记录 |
| v0.3 | SQLite + 多用户、账号体系 |
| v1.0 | 3D 图谱评估、离线包、上架 |

---

## 12. 风险与对策

| 风险 | 对策 |
|---|---|
| DeepSeek 限流/超时 | 20s 超时 + 模板兜底 + 结果缓存 |
| 小程序包体积超限 | 图谱分图加载、音频不打包、按需分包 |
| 跨端 API 差异 | `client/api` 与 `client/utils/platform.js` 集中适配 |
| 真人数据合规 | 单机存储、不上传健康数据到第三方；仅提示词内使用且脱敏 |

**文档结束**
