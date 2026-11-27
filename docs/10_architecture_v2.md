# 10 · 商用级架构规划 v2

> 文件路径：`D:\DS_WorkArea\fit_muscle_trainer\docs\10_architecture_v2.md`
> 状态：v1.1 落地基线（本阶段只做「架构 + 设计系统基础」，逐步填充）

---

## 1. 目标与原则

把 MuscleFit 从「能跑的 Demo」升级为「可商用产品」，同时守住既定硬规则：

1. **轻量化**：不引重依赖、不做原生编译、不引 ORM/重型动画库。
2. **文档/代码分离**：所有设计决策先落在 `docs/`，代码只在 `src/`。
3. **权威来源 + 免责**：内容只来自 NSCA/ACE/运动解剖学教材，AI 方案带免责。
4. **垂直深度而非广度**：功能数量不可能超过 Keep，差异锁定「肌肉 → 动作 → 感受 → 进阶」这条链。
5. **跨端一致**：H5 / 小程序 / App 三端共用一套组件与设计令牌。

---

## 2. 前端架构（分层）

```
src/client/src/
├── api/            # 接口封装（request / api 对象）
├── components/     # 通用组件（图谱、媒体、轮播、动效单元）
├── data/           # 同步来的本地 JSON（muscles/actions/media）
├── pages/          # 页面（index / muscles / action / plan / profile）
├── store/          # 轻量全局状态（v1.1 起新增，见 §2.1）
├── utils/          # 工具（speech、timer、format）
├── App.vue         # 全局设计令牌 + 动效 keyframes + 公共工具类
├── uni.scss        # SCSS 变量（最小化）
├── pages.json      # 路由与全局样式
└── manifest.json   # 应用配置
```

### 2.1 状态管理选型（决策）

| 方案 | 结论 | 理由 |
| --- | --- | --- |
| 手写 reactive store | **采用** | 数据量小（用户档案 + 当前计划），一个 `src/store/index.js` 导出 `reactive()` 对象即可，零依赖 |
| Pinia | 不引（预留） | 额外依赖 + 构建链路；等出现「多页面共享 + 持久化 + 模块化」强需求再上 |
| 全局 storage 直读 | 兜底 | 页面加载时 `uni.getStorageSync` 直读，够用、无额外抽象 |

决策理由：本项目状态只有「用户档案」和「当前计划」两块，一个 40 行 reactive store 足够，符合轻量约束。

### 2.2 组件边界

- **纯展示组件**（无副作用）：`MuscleMap`、`ActionMedia`、`MfSwiper`、`MfCountUp`、`MfTag`。
- **业务组件**（读数据）：详情页内的「分步要领」「易错点」区块。
- 组件一律 `props` 进 / `emit` 出，不直接 import 页面状态。

---

## 3. 设计系统（Design Token）

### 3.1 色板（Keep 风黑黄 + 中性灰）

| Token | 值 | 用途 |
| --- | --- | --- |
| `--mf-yellow` | `#ffd400` | 主强调色 / CTA / 高亮 |
| `--mf-yellow-soft` | `#fff8cc` | 强调色浅底 / 免责条 |
| `--mf-ink` | `#111111` | 主文字 / 深色块 |
| `--mf-gray` | `#8a8a8a` | 次级文字 |
| `--mf-line` | `#ececec` | 分割线 / 描边 |
| `--mf-bg` | `#f6f6f6` | 页面底色 |
| `--mf-danger` | `#e5484d` | 易错点 / 危险提示 |
| `--mf-ok` | `#46a758` | 达标 / 正向 |

### 3.2 间距 / 圆角 / 阴影

- 间距 8rpx 栅格：`4 / 8 / 12 / 16 / 24 / 32 / 40 / 48` rpx。
- 圆角：卡片 `24rpx`、按钮 `16rpx`、标签 `8rpx`、胶囊 `999rpx`。
- 阴影只保留一级：`0 8rpx 24rpx rgba(0,0,0,0.06)`，不做多层立体阴影。

### 3.3 字体

- 数字用等宽字形 `font-variant-numeric: tabular-nums`（统计数字对齐，避免跳动）。
- 标题字重 800、正文 400、次级 600。

### 3.4 动效（决策）

**不引第三方动画库**（小程序对动画库兼容差，且违背轻量约束），只用两类原生手段：

1. CSS `transition`（0.2s ease）—— 按钮按下、卡片悬停、tab 切换。
2. CSS `@keyframes` —— 6 个克制动画，全部定义在 `App.vue` 全局：
   - `mf-fade-up`（进入上移淡入，0.4s）
   - `mf-fade-in`（纯淡入，0.3s）
   - `mf-pop`（缩放弹出，0.25s）
   - `mf-slide-in`（横滑进入，0.3s）
   - `mf-shimmer`（骨架屏扫光）
   - `mf-pulse`（节拍提示 / 组间休息呼吸）

命名统一 `mf-` 前缀，动画只做「进入」不做「退出」（退出动画在小程序上需要额外 JS 计时，先不做）。

---

## 4. 组件库选型（决策记录）

**评估对象**：`Moonofweisheng/wot-design-uni`（2301★ MIT，Vue3+TS uni-app 组件库，70+ 组件，支持暗黑模式/国际化/自定义主题）。

**结论**：v1.1 阶段**不引入**，手写设计系统；wot-design-uni 作为 v1.2+ 表单/选择器场景的候选。

**理由**：
1. 轻量约束优先——当前手写组件已覆盖图谱/媒体/计划卡，引入整套库收益低、体积大。
2. 需要强定制 Keep 风——组件库默认样式与我们的黑黄令牌冲突，定制成本 ≈ 手写成本。
3. 本机沙箱无法跑 Vite 构建，引入新依赖无法即时验证，风险不可控。

**触发切换条件**（满足任一即重新评估）：表单复杂度显著上升、需要多端一致的高级选择器、手写组件出现 3 处以上重复轮子。

---

## 5. 数据架构（单一数据源 → 同步）

```
assets/                     # 源（人类维护）
  ├── vendor/               # 上游 MIT 素材（bodyFront/bodyBack.ts、LICENSE）
  ├── media/gifs/           # 动作演示 GIF（源）
  ├── audio/                # TTS mp3（源）
  └── anatomy/              # 渲染出的正/背 SVG
src/shared/data/            # 单一事实源 JSON
  ├── muscles.json          # 15 肌群
  ├── actions.json          # 37 训练 + 16 拉伸
  └── media.json            # GIF 索引 + 授权
scripts/
  ├── build-anatomy.mjs     # vendor ts → anatomy-data.js
  ├── build-media.mjs       # 本地 GIF → media.json
  ├── sync-data.mjs         # shared/data + gifs → client
  ├── render-anatomy.mjs    # anatomy-data.js → front/back.svg
  └── verify-client.mjs     # 静态自检
```

**原则**：所有数据改 `assets`/`src/shared`，绝不手改 `src/client/src/data/`（同步产物，已 gitignore）。

---

## 6. 后端架构（现状 + 扩展点）

现状（已上线于阶段 5）：Node22 + Express，`src/server/src/` 分层 routes/lib/middleware，JSON 文件存储，Mock 规则引擎 + DeepSeek 兜底，V1–V10 计划校验。

v2 扩展点（不提前实现，仅预留接口边界）：
- `plan.days` 加 `date` 字段 → 支持日程页周期视图（v1.3）。
- 新增 `/workout/log`（训练记录）、`/workout/stats`（进步曲线）、`/plan/cycle`（周期生成）。
- 存储仍用 JSON 文件；单机部署足够，用户量到万级再评估 SQLite/Postgres。

---

## 7. 商业级质量清单

| 维度 | 落地项 |
| --- | --- |
| 性能 | 首页骨架屏、图片懒加载（GIF 按需）、数据本地缓存、接口 30s 超时 |
| 错误处理 | 统一错误码、Mock/AI 双源兜底、语音三级降级（mp3 → speechSynthesis → 文字） |
| 安全 | `.env` 不入库、计划校验 10 条硬规则、伤病禁用动作映射、限流 |
| 合规 | 内容免责、媒体署名（Gym visual / MIT）、iOS IAP / 小程序禁虚拟支付（见 09） |
| 可维护 | 文档/代码分离、静态自检脚本、组件 props/emit 契约 |

---

## 8. 分期实施计划

| 期 | 内容 | 状态 |
| --- | --- | --- |
| v1.1 | 设计系统基础 + 首页轮播 + 文案去 AI 感 + 动效基建 | **进行中（本阶段）** |
| v1.2 | 肌束级图谱（三层）+ 动作阶梯（prevId/nextId/feel/setup/checkpoints）+ 进阶判定 | 待 |
| v1.3 | 登录（免登录 + 微信/Apple）+ 训练记录 + 日程页 + 周期 | 待 |
| v2.0 | 付费（一次性买断进阶包）+ 80 动作扩容 | 待 |

---

## 9. 决策记录（ADR 摘要）

- **ADR-01 状态管理**：手写 reactive store，不引 Pinia（轻量优先）。
- **ADR-02 组件库**：不引 wot-design-uni，手写设计系统（定制成本 ≈ 手写成本）。
- **ADR-03 动效**：原生 CSS transition + 6 个 keyframes，不引动画库（小程序兼容）。
- **ADR-04 存储**：后端 JSON 文件，万级用户前不换数据库。

---

## 10. 本阶段（v1.1 第一步）产出清单

1. `docs/10_architecture_v2.md`（本文档）。
2. `App.vue`：补全设计令牌（danger/ok/bg/阴影/间距变量）+ 6 个动效 keyframes。
3. 新增 `components/MfSwiper.vue`（轮播）、`components/MfCountUp.vue`（数字滚动）。
4. 重写 `pages/index/index.vue`：轮播 + 统计数字滚动 + 文案去 AI 感。
5. `verify-client.mjs`：把新组件加入 SFC 编译清单。
6. 跑 `node scripts/verify-client.mjs` 确认全绿。

### 10.1 v1.1 后续产出（增量）

7. **动作三字段**：`actions.json` 16 个核心动作补 `setup`/`feel`/`checkpoints`；`pages/action/detail.vue` 渲染「先摆好 / 该有的感受 / 自检一下」三卡片（v-if 条件渲染）；`verify-client.mjs` 新增三字段覆盖检查（≥10）。
8. **日程周视图**：`pages/plan/index.vue` 顶部加周一~周日周条（练/休标签、今日高亮、点击只看当天、可切回全部），纯前端，`dayOfWeek` 1–7（1=周一）；「1/3/6 月周期 + 月历 + date 字段」留到 v1.3（见 §6 后端扩展点）。

### 10.2 v1.2 肌束级图谱（第一步）

9. **肌群三字段**：`muscles.json` 全部 15 块补 `plainExplain`（大白话）/ `palpation`（怎么找到它）/ `heads`（肌束，14 块有、external-oblique 单块为空数组）。
10. **图谱面板**：`pages/muscles/index.vue` 渲染「大白话」黄框 + 「它分成几块」肌束卡片（name+focus）+「怎么找到它」触诊框。
11. **验证**：`verify-client.mjs` 新增「大白话+触诊 ≥15」「肌束 ≥10」两项，当前 **30/30**。
12. **SVG 重描留后期**：肌束级目前走「热区选中 + 三束卡片过渡」，逐肌束 SVG 重描列入 v1.2 后期（成本高、收益在增肌老手）。

### 10.3 v1.2 动作阶梯 + 进阶判定（第二步，收尾）

13. **动作阶梯数据**：`actions.json` 23 个核心动作补 `ladderId`/`level`/`prevId`/`nextId`/`unlock`/`expected`，构成 9 条阶梯（push/row/vertical-pull/squat/hinge/glute/triceps/core-flex/core-anti），链条 prev/next 严格对称、无悬空。进阶条件遵循 NSCA 渐进超负荷（标准完成组次且不吃力）。
14. **详情页进阶路线**：`pages/action/detail.vue` 在「练完拉伸」后加「进阶路线」卡片（更简单/现在/更难 三行 + 「练到什么程度进阶」unlock + 「这一级算达标」expected），按 `ladderId` 条件渲染。
15. **进阶判定纯函数**：`src/server/src/lib/progression.js` 导出 `evaluateProgression({ action, sessions, now })`，规则：达标单次 = 组≥defaultSets 且次≥defaultReps 且 RPE≤7 且痛≤1；进阶 = 最近连续 2 周每周 ≥1 次达标（且动作有 nextId）；退化 = 最近 2 次任一 pain≥3。配套 `src/server/scripts/test-progression.mjs` 单测 6 例全过。
16. **验证**：`verify-client.mjs` 新增「阶梯覆盖 ≥20」「prev/next 无悬空」「链条对称」「expected 非空」四项，当前 **34/34**；后端 `smoke.mjs` 仍 **24/24**。
17. **落库留到 v1.3**：训练记录（date/sets/reps/rpe/pain）与进阶提示 UI 在 v1.3 登录+记录阶段接入，本轮仅交付纯函数 + 单测。

### 10.4 v1.3 训练记录 + 统计（后端层，第一步）

18. **训练记录接口**：新增 `src/server/src/lib/workout.js`（校验/落库/查询/统计/进阶衔接）与 `src/server/src/routes/workout.js`，4 个端点：`POST /workout/log`、`GET /workout/log`、`GET /workout/stats`、`GET /workout/progression/:actionId`。记录字段 {date, actionId, planId, sets, reps, rpe, pain, note}，存储到 `src/server/data/workouts.json`（复用 readAll/writeAll，零新增依赖）。
19. **进阶判定接真实数据**：`getProgressionFor(actionId)` 读落盘记录喂给 v1.2 的 `evaluateProgression`。修复 `progression.js` 一处真 bug：`defaultReps` 是字符串范围（如 `10-15`），`session.reps >= "10-15"` 恒 false → 加 `parseRepTarget()` 取下限数字。
20. **验证**：`scripts/smoke.mjs` 新增 [5] 训练记录段（记录/非法组数/未知动作/历史/统计/连续2周进阶/404），后端 **33/33**；`test-progression.mjs` 仍 **6/6**。文档 docs/03_api.md 接口清单补 12–15 号端点。
21. **前端打卡交互**：`pages/plan/index.vue` 顶部加统计条（连续打卡/累计组数/训练天数，读 `/workout/stats`）；每个主训练行右侧加「打卡」按钮 → 底部弹打卡面板（RPE 轻松/适中/吃力/力竭 + 疼痛 没有/轻微/中等/明显 + 确认/取消）→ `POST /workout/log`，成功后勾选标记并刷新统计；已完成标记按日期缓存到本地 `mf_done_{yyyy-mm-dd}`。`src/client/src/api/index.js` 加 `logWorkout`/`workoutStats`/`workoutLog`。客户端 verify 仍 **34/34**。
22. **长周期 + 月历**：新增 `src/server/src/lib/cycle.js` 的 `buildCycle(plan,{months,startDate})` 纯函数（周一起始、months 1/3/6 校验、把周计划模板锚定到具体日期，返回 `{cycleId,months,startDate,endDate,weeks,totalSessions,schedule[]}`）；`routes/plan.js` 加 `POST /plan/cycle`；`smoke.mjs` 新增 [6] 长周期段 → 后端 **38/38**。前端 `pages/plan/index.vue` 加周/月视图 toggle + 月历（7 列 grid、训练日黑底黄字、today 黄框、点击看当天详情、‹› 翻月），`api/index.js` 加 `buildCycle(planId,opts)`；月历 mock `assets/mock/month-calendar.{html,png}`。客户端 verify **34/34**。
23. **留 v1.3 后续**：登录/账号绑定（免登录优先 + 微信/Apple）；训练记录目前仅本地落盘，跨设备同步待登录层接入后补。
24. **登录/账号绑定（v1.3 收尾）**：新增 `src/server/src/lib/auth.js`（`getOrCreateUserId` 本地免登录身份、`getAuthStatus`、`bindWechat` code→session）+ `src/server/src/routes/auth.js`（`GET /auth/status`、`POST /auth/bind-wechat`）；`config.js` 加 `auth.{wechatAppId,wechatSecret,appleClientId}`（describeConfig 只回 `wechatConfigured/appleConfigured`，绝不回密钥）；`errors.js` 加 `NOT_CONFIGURED`（503）。未配置 AppID/Secret 时 bind-wechat 明确返回「微信登录未配置」，配置后走真实 jscode2session（已写好、只待凭证）。`smoke.mjs` 新增 [7] 登录段 → 后端 **41/41**。前端 `pages/profile/index.vue` 加「账号」卡（本地访客/已绑定微信/Apple 状态 + 微信登录按钮，未配置时置灰提示），`api/index.js` 加 `authStatus/bindWechat`。`.env.example` 补 WECHAT_APPID/WECHAT_SECRET/APPLE_CLIENT_ID。客户端 verify **34/34**。
25. **v1.3 全部完成**；下一阶段 **v2.0**：付费（免费+一次性买断进阶包，iOS IAP / Android 微信支付 / 小程序禁虚拟支付）+ 内容扩充（目标 80 动作、逐肌束 SVG 重描）。
26. **v2.0 内容扩充第一批（+14 动作 → 51 力量 + 16 拉伸 = 67）**：一次性脚本给 `actions.json` 增补 14 个动作并同步 `muscles.json` exerciseIds——肩 4（bb-overhead-press/machine-shoulder-press/cable-lateral-raise/bw-pike-push-up）、臂 4（bb-curl/db-concentration-curl/db-triceps-kickback/cable-curl）、核心 4（cable-crunch/bw-side-plank/bw-mountain-climber/bw-russian-twist）、小腿 1（machine-seated-calf-raise）、胸 1（machine-chest-press）；每个都带 setup/feel/checkpoints 三字段（内容按 NSCA-CSCS/ACE）。首页统计 37→51。docs/action_library.md 头部版本 v0.2 与 §3 计数同步。后端 smoke 数据规模断言改「≥60」，仍 **41/41**；客户端 verify **34/34**（动作三字段覆盖升至 30）。
27. **v2.0 内容扩充第二批（+13 动作 → 61 力量 + 19 拉伸 = 80，达标）**：背 +3（cable-straight-arm-pulldown/machine-seated-row/db-pullover）、腿 +3（db-goblet-squat/machine-leg-extension/machine-leg-curl）、臀 +2（bw-step-up/cable-glute-kickback）、胸 +1（db-incline-press）、肩 +1（db-front-raise）、拉伸 +3（st-hip-flexor/st-thoracic-rotation/st-glute-seated）。**顺带修一处数据 bug**：第一批 14 个动作的 `drivePoints` 误写成字符串（旧动作是数组），详情页 `(drivePoints||[]).join()` 会 TypeError；本次统一把字符串 drivePoints 归一化为数组，并在 detail.vue 加 `driveText` computed 与 `Array.isArray` 防御（AI 若返回字符串也不崩）。首页统计 51→61；docs/action_library.md 版本 v0.3。内容扩充达标 80/80。
28. **v2.0 付费架构（一次性买断进阶包，¥68 标准 / ¥39 早鸟）**：`config.js` 加 `payment.{wechatPayMchId,wechatPayKey,appleSharedSecret,price:68,earlyBirdPrice:39,currency:CNY}`（describeConfig 只回 wechatPayConfigured/applePayConfigured 布尔）；新增 `src/server/src/lib/payment.js`（`priceInfo/getEntitlement/createOrder/unlockPro`，权益落 `src/server/data/entitlements.json`、订单落 `orders.json`）+ `src/server/src/routes/payment.js`（`GET /payment/status`、`POST /payment/order`、`POST /payment/verify`）；未配置对应渠道一律 503 `NOT_CONFIGURED`，绝不伪造开通；真机收银台/验签留待接入微信支付 v3 与 Apple verifyReceipt（需商户号/共享密钥）。前端 `api/index.js` 加 `paymentStatus/createOrder`，`pages/profile/index.vue` 加「进阶包」卡（免费版/已解锁 + ¥39 升级按钮，未配置置灰「待配置」）。`.env.example` 补 WECHAT_PAY_MCHID/WECHAT_PAY_KEY/APPLE_SHARED_SECRET/PRICE/EARLY_BIRD_PRICE。smoke 新增 [8] 支付段 → 后端 **47/47**；客户端 verify **34/34**。

---

## 11. 安全声明

本文档与全部代码不替代专业医疗建议。有骨关节损伤、慢性疾病或术后人群，使用任何训练计划前请先遵医嘱。
