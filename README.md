# MuscleFit · 轻量化肌肉解剖健身助手

> 点人体图选肌肉 → 看对应训练/拉伸动作 → 读要领与禁忌 → 按身体情况生成计划 → 语音播报要点

一个「**看得懂肌肉，才练得对动作**」的轻量健身助手。对标 Keep，但砍掉社交、打卡社区、商城，专注解决普通健身者最头疼的三件事：**不知道练哪块肉、不知道动作对不对、不知道怎么安排和坚持**。

---

## ✨ 核心功能

| 功能 | 说明 |
|---|---|
| 🗺️ 交互式肌肉图谱 | 2D SVG 正/背双视图，15 块肌肉可点选，展示名称/位置/起止点/功能/训练/拉伸 |
| 💪 动作库 80 个 | 61 个训练 + 19 个拉伸，按器械分类：自重 / 哑铃 / 杠铃 / 固定器械 / 绳索 / 弹力带 |
| 🎯 动作三字段 | 每个核心动作有「先摆好 setup · 该有的感受 feel · 自检一下 checkpoints」 |
| 📈 动作阶梯 + 进阶判定 | 9 条进阶链（如 俯卧撑→哑铃卧推→杠铃卧推），按连续达标自动判定进阶 / 退化 |
| 🗓️ 训练计划 | AI 定制计划 + 周视图 + 1/3/6 月长周期月历 |
| 📝 训练记录 | 打卡 + RPE/疼痛记录 + 组间休息倒计时 + 连续打卡统计 |
| 🔊 AI 语音播报 | 53 条动作要领 mp3，服务端预生成 + 浏览器 TTS 三级降级 |
| 🤖 DeepSeek 生成计划 | 按身体情况/目标/器械/伤病生成计划，无 Key 时 Mock 规则引擎兜底 |

---

## 📸 功能截图

**首页 / 图谱 / 动作详情（Keep 风 UI）**

![首页/图谱/详情](assets/mock/ui-preview.png)

**交互式人体图谱（正/背，选中高亮）**

![肌肉图谱正背](assets/anatomy/preview.png)

**肌束级图谱（三角肌三束 + 大白话 + 触诊）**

![肌束级图谱](assets/mock/muscle-panel.png)

**动作详情页 · GIF 演示 + 播放条**

![动作详情 GIF](assets/mock/detail-with-gif.png)

**进阶路线（更简单 → 现在 → 更难）**

![进阶路线](assets/mock/ladder-card.png)

**训练日程 · 周视图 / 月历**

![周视图](assets/mock/week-strip.png)  ![月历](assets/mock/month-calendar.png)

**训练打卡（RPE + 疼痛记录）**

![训练打卡](assets/mock/workout-log.png)

---

## 🛠 技术栈

- **前端**：uni-app（Vue 3 + Vite），App 首发、H5 可跑、小程序可选编译；手写设计系统（不引重型组件库）
- **后端**：Node 22 + Express，JSON 文件存储（零原生编译、不引 ORM）
- **AI**：DeepSeek（deepseek-chat）生成计划与文案，超时/失败自动降级模板
- **图谱**：2D SVG 人体肌肉图（MIT 真实解剖数据，成本低、跨端友好）
- **语音**：服务端预生成 mp3 + 浏览器 Web Speech 兜底
- **数据**：单一数据源 `src/shared/data/`，脚本同步进前端

---

## 🚀 快速开始

```bash
# 后端（Node ≥ 22）
cd src/server
npm install
copy .env.example .env     # 填入 DEEPSEEK_API_KEY；没有 Key 就把 AI_MOCK 改成 1
npm start                  # http://127.0.0.1:3000/health

# 前端 H5
cd ../client
npm install
npm run dev:h5             # http://localhost:5173
```

没有 Key 也能完整体验：`AI_MOCK=1` 时计划走本地规则引擎，接口结构与真实 AI 完全一致。

App / 小程序打包见 [docs/06_release_checklist.md](docs/06_release_checklist.md)。

---

## 📁 目录结构

```
fit_muscle_trainer/
├─ docs/                  所有 Markdown 文档（需求/知识库/接口/架构/部署）
├─ src/
│  ├─ shared/data/        肌肉 / 动作 / 媒体索引（单一数据源）
│  ├─ server/             Node 22 + Express 后端
│  └─ client/             uni-app（Vue 3 + Vite）前端
├─ assets/
│  ├─ anatomy/            正/背 SVG 与高清预览
│  ├─ media/gifs/         动作演示 GIF
│  ├─ audio/              语音 mp3（git 忽略，可重新生成）
│  ├─ vendor/             第三方素材原始文件与授权
│  └─ mock/               UI 设计稿与截图
└─ scripts/               数据同步、校验、图谱与素材生成
```

---

## 📚 文档地图

| 文档 | 内容 |
|---|---|
| [01_project_prd.md](docs/01_project_prd.md) | 产品定位、痛点、功能与非需求、技术选型、风险 |
| [muscle_knowledge_base.md](docs/muscle_knowledge_base.md) | 15 块肌肉解剖与训练/拉伸要点、权威来源分级 |
| [action_library.md](docs/action_library.md) | 80 个动作完整库（要领/发力/易错/禁忌/阶梯） |
| [02_architecture.md](docs/02_architecture.md) | 前后端结构、数据流、Mock 模式 |
| [03_api.md](docs/03_api.md) | 接口清单、计划 Schema、校验规则、伤病映射 |
| [04_frontend.md](docs/04_frontend.md) | 页面与交互、图谱热区、设计令牌、验证方式 |
| [05_media_tts.md](docs/05_media_tts.md) | 演示素材来源与授权、语音降级、组间休息 |
| [06_release_checklist.md](docs/06_release_checklist.md) | H5/App/小程序打包与上线前逐项清单 |
| [07_deploy_guide.md](docs/07_deploy_guide.md) | GitHub 推送、服务器部署、Nginx/HTTPS |
| [08_next_steps.md](docs/08_next_steps.md) | 剩余待办 + 免费服务器选型 |
| [09_optimization_roadmap.md](docs/09_optimization_roadmap.md) | v1.1–v2.0 商用升级路线 |
| [10_architecture_v2.md](docs/10_architecture_v2.md) | 商用级架构 v2：分层、设计令牌、动效、ADR |

---

## ⚠️ 安全声明

- 所有健身内容参考 **NSCA、ACE 与运动解剖学教材**等权威来源，拒绝网红野路子。
- **仅供健身学习参考，不能替代专业教练或康复师；有骨关节损伤、慢性病人群请遵医嘱**。
- AI 生成的训练计划仅作参考，如有疼痛请立即停止。

## 📄 授权与免责

- 人体图谱：MIT © [HichamELBSI/react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter)，原文见 `assets/vendor/LICENSE-body-highlighter.txt`
- 动作演示：数据 MIT © [hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset)；媒体 © [Gym visual](https://gymvisual.com/)，按其许可在 180×180 下署名分发
- 语音：开发期由公开朗读接口生成，**商用请替换**为 edge-tts 或自建 TTS
