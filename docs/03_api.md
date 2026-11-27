# MuscleFit 接口文档（v0.1）

> **文件路径**：`D:\DS_WorkArea\fit_muscle_trainer\docs\03_api.md`
>
> 关联：`02_architecture.md`（模块与数据流）、`muscle_knowledge_base.md`、`action_library.md`

---

## 1. 通用约定

| 项 | 约定 |
|---|---|
| Base URL | `http://127.0.0.1:3000/api/v1`（生产替换域名） |
| 版本 | 路径带 `v1`，破坏性变更升 `v2` |
| 编码 | UTF-8，`Content-Type: application/json` |
| 鉴权 | v0.1 无鉴权（单机）；v0.3 引入账号后改为 Bearer Token |
| 时间 | ISO 8601，如 `2026-11-16T09:00:00+08:00` |
| 单位 | 身高 cm、体重 kg、时长秒 |

### 1.1 成功响应

```json
{ "ok": true, "data": {}, "meta": { "requestId": "r_7f3a", "cached": false } }
```

### 1.2 失败响应

```json
{ "ok": false, "error": { "code": "INVALID_INPUT", "message": "daysPerWeek 必须为 1-7", "details": [] }, "requestId": "r_7f3a" }
```

---

## 2. 错误码

| code | HTTP | 含义 | 客户端处理 |
|---|---|---|---|
| `INVALID_INPUT` | 400 | 参数校验失败 | 高亮对应表单项 |
| `NOT_FOUND` | 404 | 资源不存在 | 提示并返回上一页 |
| `PLAN_VALIDATION_FAILED` | 422 | AI 计划未通过校验 | 展示原因，提供「重新生成」 |
| `RATE_LIMITED` | 429 | 触发限流 | 提示稍后重试 |
| `AI_TIMEOUT` | 504 | AI 超时（20s） | 自动降级模板（见 §9） |
| `AI_UPSTREAM_ERROR` | 502 | 上游返回异常 | 同 AI_TIMEOUT |
| `TTS_FAILED` | 502 | 语音合成失败 | 提示「暂无法播放」，展示文字 |
| `NOT_CONFIGURED` | 503 | 功能未配置（如微信 AppID 未设） | 提示「需后端配置后启用」 |
| `INTERNAL` | 500 | 未预期错误 | 通用错误提示 |

---

## 3. 接口清单

| # | 方法 | 路径 | 用途 | 阶段 |
|---|---|---|---|---|
| 1 | GET | `/health` | 健康检查 | 5 |
| 2 | GET | `/muscles` | 肌肉列表（图谱初始化） | 5 |
| 3 | GET | `/muscles/:id` | 肌肉详情 | 5 |
| 4 | GET | `/actions` | 动作列表（按肌肉/器械筛选） | 5 |
| 5 | GET | `/actions/:id` | 动作详情 | 5 |
| 6 | GET | `/tts` | 获取播报音频 URL | 7 |
| 7 | GET | `/user/profile` | 读取用户档案 | 5 |
| 8 | PUT | `/user/profile` | 保存用户档案 | 5 |
| 9 | POST | `/plan/generate` | 生成训练计划 | 5 |
| 10 | POST | `/plan/adjust` | 局部调整计划 | 8 |
| 11 | GET | `/plan/:planId` | 读取已生成计划 | 5 |
| 12 | POST | `/workout/log` | 记录一次训练（打卡） | 9 |
| 13 | GET | `/workout/log` | 查询训练历史 | 9 |
| 14 | GET | `/workout/stats` | 训练统计（连续/总组数/按动作） | 9 |
| 15 | GET | `/payment/status` | 进阶包状态与价格 | 10 |
| 16 | POST | `/payment/order` | 创建买断订单 | 10 |
| 17 | POST | `/payment/verify` | 核销支付开通进阶包 | 10 |
| 15 | GET | `/workout/progression/:actionId` | 某动作进阶判定 | 9 |

---

## 4. 接口详情

### 4.1 GET /health

```json
{ "ok": true, "data": { "version": "0.1.0", "mock": true, "aiReachable": false, "uptimeSec": 128 } }
```

### 4.2 GET /muscles

响应 `data` 为数组，元素为精简卡片（不含起止点）：

```json
[ { "id": "pectoralis-major", "nameCn": "胸大肌", "nameEn": "Pectoralis major",
    "region": "chest", "views": ["front"], "hotspotId": "hotspot-chest-front" } ]
```

### 4.3 GET /muscles/:id

```json
{ "id": "pectoralis-major", "nameCn": "胸大肌", "nameEn": "Pectoralis major", "nameLat": "Musculus pectoralis major",
  "region": "chest", "location": "胸前壁浅层", "origin": "锁骨内侧半、胸骨、第1-6肋软骨",
  "insertion": "肱骨大结节嵴", "actions": ["肩内收", "内旋", "水平内收"],
  "synergists": ["deltoid"], "antagonists": ["rhomboids", "trapezius"],
  "exerciseIds": ["db-bench-press", "bb-bench-press"], "stretchIds": ["st-doorway-chest"],
  "cautions": ["卧推时肩胛骨后缩下沉"], "sourceRefs": ["S1", "S3"] }
```

### 4.4 GET /actions

查询参数（全部可选，`,` 分隔多值）：

| 参数 | 类型 | 说明 |
|---|---|---|
| `muscleId` | string | 目标肌群 ID，如 `pectoralis-major` |
| `equipment` | string | `bodyweight,dumbbell,barbell,machine,band` |
| `category` | string | `strength` / `stretch` |
| `difficulty` | number | 1–3，返回 ≤ 该值 |
| `q` | string | 关键词，匹配中英文名 |

响应为动作摘要数组（不含要领全文），字段：`id, nameCn, equipment, category, difficulty, primaryMuscles, thumbnail`。

### 4.5 GET /actions/:id

```json
{ "id": "db-bench-press", "nameCn": "哑铃卧推", "equipment": "dumbbell", "category": "strength",
  "difficulty": 1, "primaryMuscles": ["pectoralis-major"], "secondaryMuscles": ["deltoid", "triceps-brachii"],
  "cues": ["仰卧，肩胛骨后缩下沉贴凳", "哑铃位于乳线两侧，肘约 45 度", "下放至大臂略低于躯干"],
  "drivePoints": ["推起时想象把哑铃向中间夹"], "mistakes": ["耸肩前顶肩", "肘部外展 90 度"],
  "defaultSets": 4, "defaultReps": "8-12", "restSec": 90,
  "contraindications": ["肩袖损伤慎做"], "stretchIds": ["st-doorway-chest"],
  "ttsText": "哑铃卧推。仰卧，肩胛骨后缩下沉贴凳。推起时想象把哑铃向中间夹。注意不要耸肩。",
  "thumbnail": "/static/actions/db-bench-press.svg" }
```

### 4.6 GET /tts

| 参数 | 必填 | 说明 |
|---|---|---|
| `actionId` | 是 | 动作 ID，服务端据 `ttsText` 合成 |
| `voice` | 否 | `female`（默认）/ `male` |
| `speed` | 否 | 0.8 / 1.0（默认）/ 1.2 |

```json
{ "ok": true, "data": { "url": "/audio/a1b2c3.mp3", "durationSec": 12, "cached": true } }
```

> 合成失败返回 `TTS_FAILED`；客户端降级为展示文字，不阻塞主流程。

### 4.7 / 4.8 用户档案

方法：`GET /user/profile`、`PUT /user/profile`

```json
{ "userId": "local-default", "heightCm": 175, "weightKg": 70, "age": 28, "sex": "male",
  "experience": "beginner", "goal": "hypertrophy", "daysPerWeek": 3, "sessionMinutes": 45,
  "equipment": ["bodyweight", "dumbbell"], "injuries": ["knee"], "notes": "" }
```

字段约束：

| 字段 | 取值 |
|---|---|
| `experience` | `beginner` / `intermediate` |
| `goal` | `hypertrophy`（增肌）/ `fat_loss`（减脂）/ `posture`（体态）/ `rehab`（康复） |
| `daysPerWeek` | 1–7 |
| `sessionMinutes` | 20–120 |
| `equipment` | 枚举数组，至少 1 项 |
| `injuries` | `none` / `shoulder` / `knee` / `lower_back` / `ankle` / `wrist` / `elbow` / `neck` |

`goal=rehab` 时服务端不生成负重计划，返回低强度方案 + 就医提示。

### 4.9 POST /plan/generate

请求：

```json
{ "userId": "local-default", "goal": "hypertrophy", "daysPerWeek": 3, "sessionMinutes": 45,
  "experience": "beginner", "equipment": ["bodyweight", "dumbbell"], "injuries": ["knee"] }
```

响应 `data` 为计划对象（§5），`meta` 追加 `source`：`ai` / `template`。

### 4.10 POST /plan/adjust

请求：

```json
{ "planId": "plan_20261116_ab12", "mode": "swap_day", "target": { "dayOfWeek": 2 }, "reason": "没时间练腿" }
```

| mode | target | 行为 |
|---|---|---|
| `swap_day` | `{ dayOfWeek }` | 只重生成该天，其他天保持 |
| `swap_action` | `{ dayOfWeek, actionId }` | 替换单个动作，器械与禁忌不变 |
| `regenerate` | — | 整体重生成（换随机种子） |

调整同样走校验器；校验失败返回 422 并保留原计划不变。

### 4.11 GET /plan/:planId

返回已落盘计划；不存在返回 404。

### 4.12 POST /workout/log

记录一次训练。请求体字段：`actionId`（必填）、`sets`（1–10，必填）、`reps`（1–100，必填）、`rpe`（1–10 可空）、`pain`（0–3 可空）、`date`（YYYY-MM-DD，缺省今天）、`planId`/`note` 可空。任一项非法返回 400 `INVALID_INPUT`（details 字段级中文）。

```json
{ "actionId": "bw-push-up", "sets": 3, "reps": 12, "rpe": 6, "pain": 0 }
```

### 4.13 GET /workout/log

返回训练历史（按日期倒序），可选查询参数 `from`、`to`（YYYY-MM-DD）、`limit`。

### 4.14 GET /workout/stats

```json
{ "totalSessions": 4, "totalEntries": 4, "totalSets": 18, "streakDays": 2,
  "last7Days": 2, "last30Days": 4, "lastWorkoutDate": "2026-11-17",
  "byAction": { "bw-push-up": { "count": 3, "sets": 13 } } }
```

### 4.15 GET /workout/progression/:actionId

衔接 v1.2 `evaluateProgression`：用已落盘训练记录判该动作「该不该进阶/退化」。

```json
{ "actionId": "bw-push-up", "advance": true, "regress": false,
  "reasons": ["最近连续 2 周每周至少 1 次达标训练…"], "sessions": [ … ] }
```

### 4.16 GET /auth/status

账号与本地身份状态（免登录也有稳定 userId）。

```json
{ "userId": "usr_abc123def456", "mode": "local",
  "wechatConfigured": false, "appleConfigured": false, "boundAt": null }
```

### 4.17 POST /auth/bind-wechat

微信登录 code→session。未配置 `WECHAT_APPID/WECHAT_SECRET` 时返回 503 `NOT_CONFIGURED`，配置后调微信 `jscode2session` 换取 openid/unionid 并落盘绑定。

```json
请求 { "code": "微信 uni.login 返回的 code" }
响应 { "userId": "usr_…", "openid": "o…", "unionid": "…" }
```

### 4.18 GET /payment/status

进阶包购买状态 + 各支付渠道是否已配置 + 价格（**不含任何密钥**）。

```json
{ "tier": "free", "unlocked": false, "oneTime": true,
  "price": 68, "earlyBirdPrice": 39, "currency": "CNY",
  "wechatPayConfigured": false, "applePayConfigured": false }
```

### 4.19 POST /payment/order

创建一次性买断订单。`provider` 为 `wechat` 或 `apple`；对应渠道未配置时返回 503 `NOT_CONFIGURED`。

```json
请求 { "provider": "wechat" }
响应 { "orderId": "ord_…", "amount": 68, "currency": "CNY", "provider": "wechat" }
```

### 4.20 POST /payment/verify

核销支付并开通进阶包（落 `entitlements` 记录）。真实实现需接入微信支付 v3 回调验签 / Apple `verifyReceipt`；未配置返回 503 `NOT_CONFIGURED`，**绝不伪造开通**。

```json
请求 { "provider": "wechat", "orderId": "ord_…", "price": 68 }
响应 { "tier": "pro", "unlocked": true, "provider": "wechat", "purchasedAt": "…" }
```

---

## 5. 计划 JSON Schema（服务端校验基准）

```json
{
  "planId": "plan_20261116_ab12",
  "createdAt": "2026-11-16T09:00:00+08:00",
  "goal": "hypertrophy",
  "weeks": 4,
  "daysPerWeek": 3,
  "source": "ai",
  "days": [
    {
      "dayOfWeek": 1,
      "title": "上肢推",
      "focusMuscles": ["pectoralis-major", "deltoid", "triceps-brachii"],
      "blocks": [
        { "actionId": "db-bench-press", "sets": 4, "reps": "8-12", "restSec": 90, "loadHint": "RIR 2" }
      ],
      "stretches": [
        { "actionId": "st-doorway-chest", "sets": 2, "durationSec": 30 }
      ],
      "estimatedMinutes": 42
    }
  ],
  "safetyNotes": ["膝部不适时减小下蹲幅度"],
  "disclaimer": "本计划由 AI 生成，仅供参考，不能替代专业教练与康复师。"
}
```

---

## 6. 计划校验硬规则（校验器逐条执行，任一失败即 422）

| 编号 | 规则 | 失败提示 |
|---|---|---|
| V1 | 所有 `actionId` 存在于动作库 | `动作不存在：{id}` |
| V2 | 动作 `equipment` ⊆ 用户可用器械 | `缺少器械：{equipment}` |
| V3 | 动作禁忌不得与用户 `injuries` 冲突（映射见 §6.1） | `动作与伤病冲突：{id}` |
| V4 | `days.length === daysPerWeek` | `训练日数量不符` |
| V5 | 同一肌群不得连续两天作为主要目标 | `肌群恢复不足：{muscleId}` |
| V6 | 每个训练日至少 1 个拉伸，≤ 6 个 | `缺少收尾拉伸` |
| V7 | 单日动作 3–8 个；`estimatedMinutes ≤ sessionMinutes + 10` | `单日训练量超标` |
| V8 | 单日 `sets` 总和 ≤ 30 | `组数过多` |
| V9 | `experience=beginner` 时不得含 `difficulty=3` 动作 | `动作难度超纲：{id}` |
| V10 | 必须包含 `disclaimer` 与至少 1 条 `safetyNotes` | `缺少安全声明` |

### 6.1 伤病 → 禁忌动作映射

| 伤病 | 禁用 actionId |
|---|---|
| `shoulder` | `bb-bench-press`、`db-shoulder-press`、`bw-pull-up`、`bw-hanging-leg-raise` |
| `knee` | `bb-back-squat`、`db-bulgarian-split-squat`、`machine-calf-raise` |
| `lower_back` | `bb-deadlift`、`bb-row`、`bw-crunch`、`bw-hanging-leg-raise` |
| `ankle` | `machine-calf-raise`、`db-bulgarian-split-squat` |
| `wrist` | `bw-push-up`、`db-curl`、`db-hammer-curl` |
| `elbow` | `db-curl`、`bw-pull-up`、`db-overhead-triceps-ext` |
| `neck` | `db-shoulder-press`、`bw-crunch` |

---

## 7. AI 提示词设计

### 7.1 System

```
你是具备 NSCA-CSCS 与 ACE 知识背景的健身计划助手。只输出合法 JSON，不输出解释文字。
你不做医疗诊断；遇到康复诉求只给低强度方案并提示就医。
```

### 7.2 User（模板，运行时注入）

```
用户：{age}岁 {sex}，身高{height}cm 体重{weight}kg，训练基础{experience}，目标{goal}，
每周{daysPerWeek}天，每次{sessionMinutes}分钟，可用器械{equipment}，伤病{injuries}。

要求：
1. 只能从下列动作 ID 中选择，禁止编造：
{actionList}   // 格式：id | 名称 | 器械 | 难度 | 目标肌群
2. 输出符合给定 JSON Schema 的计划，days 数量必须等于 {daysPerWeek}。
3. 同一肌群不得连续两天训练；每天末尾必须安排拉伸。
4. 难度为 3 的动作不得用于 beginner。
5. 必须包含 safetyNotes 与 disclaimer 字段。
```

### 7.3 调用参数

| 参数 | 值 | 理由 |
|---|---|---|
| `model` | `deepseek-chat` | 通用能力足够，成本低 |
| `temperature` | 0.4 | 计划需要稳定，不宜过高 |
| `max_tokens` | 2000 | 单份计划足够 |
| `response_format` | `json_object` | 强约束 JSON |
| 超时 | 20 秒 | 超时即降级 |
| 重试 | 1 次（校验失败时） | 控制成本 |

---

## 8. 缓存与性能

| 对象 | 策略 |
|---|---|
| 肌肉/动作数据 | 服务启动后内存常驻，接口响应 < 10 ms |
| TTS 音频 | 文件缓存，key = hash(text + voice + speed)，命中直接返回 URL |
| 生成计划 | 不缓存（个性化），但同参数 10 分钟内可命中 `planCache` |
| 静态资源 | `Cache-Control: max-age=86400` |

---

## 9. Mock 模式（无 API Key 时）

`AI_MOCK=1` 时，`/plan/generate` 走本地规则引擎，**响应结构与真实 AI 完全一致**，`meta.source = "template"`。

规则引擎算法：

1. 按 `daysPerWeek` 选择分化模板：2 天=全身；3 天=推/拉/腿；4 天=上/下 ×2；5 天=推/拉/腿/上/下。
2. 每天从动作库按 `equipment` 与 `difficulty` 过滤，按目标肌群取 4–5 个动作。
3. 过滤 §6.1 禁忌动作。
4. 按目标填组次：增肌 4×8-12、力量 5×5、减脂 3×15。
5. 每天末尾附 1–2 个拉伸动作。
6. 填充 `safetyNotes` 与 `disclaimer`。

> 作用：阶段 5–8 全部可在无 Key 情况下联调；拿到 Key 后只需切换环境变量。

---

## 10. 变更与兼容

1. 新增字段默认向后兼容，客户端忽略未知字段。
2. 删除/重命名字段视为破坏性变更，升 `v2` 并保留 `v1` 一个版本周期。
3. 错误码只增不改，废弃码保留在表中并标注。

**文档结束**
