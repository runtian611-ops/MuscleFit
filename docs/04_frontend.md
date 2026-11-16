# 04 · 前端：骨架、肌肉图谱与计划流程

> 文件保存路径：`D:\DS_WorkArea\fit_muscle_trainer\docs\04_frontend.md`
> 版本：v0.2 · 2026-11-16 · 对应代码 `src/client`

## 1. 范围

本阶段完成 uni-app（Vue3 + Vite）客户端：5 个页面、真实解剖矢量图谱、Keep 风格视觉、档案表单与 AI 计划展示。不引入任何第三方 UI 库。

## 2. 目录结构

```
src/client/
├─ index.html / vite.config.js / package.json
└─ src/
   ├─ main.js / App.vue / pages.json / manifest.json / uni.scss
   ├─ config.js              API_BASE="/api"
   ├─ api/index.js           uni.request 封装 + 接口清单
   ├─ data/index.js          本地数据门面 + 中英文标签
   ├─ data/*.json            由 scripts/sync-data.mjs 从 src/shared/data 同步
   ├─ components/
   │  ├─ MuscleMap.vue       交互式 SVG 人体图谱
   │  ├─ anatomy-data.js     自动生成的真实解剖路径（勿手改）
   │  └─ ActionMedia.vue     动作演示位（video / gif / 占位）
   └─ pages/
      ├─ index/index.vue     首页
      ├─ muscles/index.vue   肌肉图谱
      ├─ action/detail.vue   动作详情
      ├─ plan/index.vue      训练计划
      └─ profile/index.vue   身体情况表单
```

## 3. 肌肉图谱：数据来源与授权

- 矢量数据：GitHub `HichamELBSI/react-native-body-highlighter`（**MIT**，Copyright © 2019 Hicham EL BSI）。
- 原文件保存在 `assets/vendor/bodyFront.ts`、`bodyBack.ts`、`LICENSE-body-highlighter.txt`，与上游 git blob 逐字节一致（sha 校验通过）。
- `scripts/build-anatomy.mjs` 读取原文件 → 生成 `src/client/src/components/anatomy-data.js`（约 60 KB，含授权元信息）。**不要手改生成文件**。
- 渲染坐标系：正面 `viewBox="0 0 724 1440"`，背面 `viewBox="700 0 744 1440"`（背面路径整体右移 720）。

### 肌肉 → 路径映射

| 肌肉 | id | 视图 | 来源 slug |
|---|---|---|---|
| 胸大肌 | `pectoralis-major` | 正 | chest |
| 腹直肌 | `rectus-abdominis` | 正 | abs |
| 腹外斜肌 | `external-oblique` | 正 | obliques |
| 肱二头肌 | `biceps-brachii` | 正 | biceps |
| 股四头肌 | `quadriceps` | 正 | quadriceps |
| 三角肌 | `deltoid` | 正 / 背 | deltoids |
| 斜方肌 | `trapezius` | 背（正用 neck 示意） | trapezius / neck |
| 菱形肌 | `rhomboids` | 背 | upper-back 每侧第 1 条 |
| 背阔肌 | `latissimus-dorsi` | 背 | upper-back 其余 |
| 竖脊肌 | `erector-spinae` | 背 | lower-back |
| 肱三头肌 | `triceps-brachii` | 背 | triceps |
| 臀中肌 | `gluteus-medius` | 背 | gluteal 每侧第 1 条 |
| 臀大肌 | `gluteus-maximus` | 背 | gluteal 其余 |
| 腘绳肌 | `hamstrings` | 背 | hamstring |
| 小腿三头肌 | `gastrocnemius-soleus` | 背 | calves |

渲染分三层：整幅身体灰色底图 → 未选中肌肉 `#C9C9C9` → 选中肌肉 `#FFD400` + 黑色描边并**最后绘制**（避免被相邻肌群覆盖）。点击分组 emit `select(muscleId)`。

## 4. 视觉规范（Keep 风）

| 令牌 | 值 | 用途 |
|---|---|---|
| `--mf-yellow` | `#FFD400` | 选中、CTA、强调 |
| `--mf-yellow-soft` | `#FFF8CC` | 浅黄背景 |
| `--mf-ink` | `#111111` | 标题、主按钮底 |
| `--mf-gray` | `#8A8A8A` | 次级文字 |
| 卡片圆角 | 24–28rpx | 白卡 + `#F4F4F6` 页面底 |

首页：黄底大标题「看懂肌肉 / 再练动作」、黑色统计条（15 肌群 / 37 动作 / 16 拉伸）、黄色 CTA、双入口、三步上手、免责声明。
图谱页：正面/背面切换 → 点击肌群 → 白卡详情（大字名 + 黄色部位标、位置、功能 chips、练它 / 拉它列表、黄色注意框）。
动作页：演示位、巨号标题、组次休息三宫格、黄色「记住这句」、黑圆编号分步要领、常见错误红字、禁忌、关联拉伸、底部黑色「播报动作要领」条。

## 5. 页面与路由

| 路由 | 页面 | 数据来源 |
|---|---|---|
| `/pages/index/index` | 首页 | 本地 |
| `/pages/muscles/index` | 肌肉图谱 | 本地 |
| `/pages/action/detail?id=` | 动作详情 | 本地 + `/tts`（可选） |
| `/pages/plan/index?planId=` | 训练计划 | `/plan/:id`、`/plan/adjust` |
| `/pages/profile/index` | 身体情况表单 | `/user/profile`、`/plan/generate` |

计划流程：表单保存档案 → `POST /plan/generate`（带 profile）→ 跳转 `plan?planId=` → 展示每日主训练 + 拉伸 → 单日「换一天」调 `/plan/adjust` → 「重新生成」调 `/plan/generate`。
进计划页**不会自动生成**（避免误耗 AI 调用）；无计划时显示引导按钮。

## 6. 动作演示与语音（预留）

- `ActionMedia.vue`：有媒体则循环播放（`<video autoplay loop muted>` 或 gif），无媒体显示虚线占位 + 授权角标。
- 媒体登记：`src/shared/data/media.json` → `{ items: { "<actionId>": { type, src, title, author, license, sourceUrl } } }`；文件命名 `assets/media/{actionId}.mp4|gif`。
- 规划：**同样的演示画面与 TTS 文本按 actionId 复用**，换语音/换动作都不重复制作。
- 现状：**没有随包视频**。核查结论：
  - Wikimedia Commons 的健身 GIF 体积 28–37 MB（Bodyweight Squats 37 MB、Narrow Push Ups 28 MB），不适合移动端；
  - wger 有 78 条 CC BY-SA 视频，但为 `.MOV`、需 ffmpeg 转码且动作与我们的 37 个 ID 需逐条人工匹配；
  - 授权明确的商用动作库需付费。
  → 先把接口与授权登记做好，后续可用「自录 480p 竖屏 mp4」或购买素材，逐个补进 `media.json`，前端无需改代码。

## 7. 运行与验证

```bash
# 后端
cd src\server && npm start
# 前端
cd src\client && npm install && npm run dev:h5   # http://localhost:5173
```

本执行环境的沙箱禁止创建子进程（`spawn EPERM`），Vite 构建无法在此运行，因此采用静态校验：

```bash
node scripts/build-anatomy.mjs     # 生成图谱数据
node scripts/render-anatomy.mjs    # 生成 assets/anatomy/*.svg 预览
node scripts/verify-client.mjs     # 客户端静态自检
```

当前结果：**21 项全部通过**（5 个页面存在、7 个 SFC 编译通过、15 块肌肉热区齐全、图谱含 MIT 授权信息、肌群↔动作引用无悬空等）。

UI 设计稿：`assets/mock/ui-preview.html`（静态 HTML，仅用于确认视觉方向，不是真实渲染）。

## 8. 已知限制

| 限制 | 影响 | 计划 |
|---|---|---|
| 沙箱不能跑 Vite | 未做浏览器真机实测 | 你本机 `npm run dev:h5` 验证 |
| 图谱为 2D 示意 | 解剖精度有限，不可用于医学用途 | 后续可换专业素材，接口不变 |
| 演示素材覆盖 29/37 | 8 个动作显示占位 | 见 `assets/media/README.md` 补录 |
| 小程序端内联 SVG 不兼容 | 暂只支持 H5 / App | P2 做 image + 热区层 |
| TTS 音频需换机器重生成 | `assets/audio/` 被 git 忽略 | 见 `docs/05_media_tts.md` 两条命令 |

## 9. 后续阶段

阶段 8 已完成：GIF 演示 29 个、53 条 mp3 语音、组间休息倒计时，详见 `docs/05_media_tts.md`。

阶段 9 及以后见 `docs/06_release_checklist.md`：真机联调、打包、上线前检查。

内容仅供健身学习参考，不能替代教练或康复师；有伤病或慢性病请遵医嘱。
