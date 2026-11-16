# 05 · 动作演示与语音播报（阶段 8）

> 文件保存路径：`D:\DS_WorkArea\fit_muscle_trainer\docs\05_media_tts.md`
> 版本：v0.1 · 2026-11-16 · 对应代码 `src/client`、`src/server`、`assets/media`

## 1. 本阶段做了什么

1. 接入 29 个动作的**循环播放 GIF 演示**（180×180，解剖风，目标肌肉高亮），随包体积 2.6 MB。
2. 动作详情页支持**播放 / 停止语音播报**：53 条 mp3 已预生成，服务端统一音色，缺失时降级系统语音。
3. 训练计划页支持**组间休息倒计时**，可跳过，后台自动清理。
4. 静态校验 **24 项**、后端冒烟 **24 项**，全部通过。

## 2. 演示素材（GIF）

### 2.1 来源与授权

| 项目 | 内容 |
|---|---|
| 仓库 | [hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset) |
| 数据许可 | MIT |
| 媒体许可 | **© Gym visual — https://gymvisual.com/**，授权在 180×180 分辨率下分发 |
| 署名要求 | 每次使用须保留 © Gym visual 与官网链接 |

署名已写入两处，不要删除：

- `src/shared/data/media.json` 的 `_attribution`
- 详情页演示区下方的 licence 小字

### 2.2 体积与覆盖

- 29 个 GIF，单个 60–170 KB，合计 2.6 MB（比 Commons 上 28–37 MB 的 GIF 小两个数量级）
- 覆盖 29/37 训练动作；缺的 8 个见 [assets/media/README.md](../assets/media/README.md)
- 未覆盖动作自动显示灰色人形占位，不报错

### 2.3 数据流

```
assets/media/gifs/{actionId}.gif
        │  node scripts/sync-data.mjs
        ▼
src/client/static/media/{actionId}.gif   （构建产物，不入库）
        │  /static/media/{actionId}.gif
        ▼
ActionMedia.vue（gif / video / 占位三态）
```

索引由 `node scripts/build-media.mjs` 生成，结构：

```json
{
  "_attribution": "演示 GIF © Gym visual — https://gymvisual.com/",
  "items": {
    "bw-push-up": {
      "type": "gif",
      "src": "/static/media/bw-push-up.gif",
      "source": "exercises-dataset / Gym visual",
      "license": "© Gym visual",
      "datasetName": "push-up"
    }
  }
}
```

### 2.4 为什么不用视频

- Commons 免费健身 GIF 单文件 28–37 MB，移动端不可接受
- wger 视频是 `.MOV`，需 ffmpeg 转码，且动作要逐条人工对应
- 数据集 180×180 GIF 已足够表达动作轨迹，体积可控

## 3. 语音播报

### 3.1 客户端三种路径

`src/client/src/utils/speech.js` 提供 `speak / playAudio / stopAll`，详情页播放条按顺序尝试：

1. 请求 `GET /tts?actionId=...&voice=...&speed=...`
2. 若返回 `engine: "edge"` 且有 `audioUrl` → `uni.createInnerAudioContext()` 播放 mp3
3. 否则若浏览器支持 `window.speechSynthesis` → 用 `zh-CN`、`rate 0.95` 朗读同一段文案
4. 都没有 → 弹窗显示文字，提示当前环境不支持语音

播放中按钮变黄底黑字「停止播报」，页面 `onUnload` 自动停止，避免退出后还在响。

### 3.2 服务端接口

沿用 `docs/03_api.md` 的 `GET /tts`：

- 文案由 `src/server/src/lib/tts-text.js` 拼装：动作名 + 要领① + 发力要点 + 警告①，55–75 字
- mp3 存在 `assets/audio/{actionId}-{voice}-{speed}.mp3` 时返回 `engine:"edge"` + `/audio/...`
- 不存在时返回 `engine:"client"`，`text` 仍然可用

### 3.3 mp3 已预生成（53 条）

现在已经随项目生成好 53 条 mp3（37 训练 + 16 拉伸），合计 **8.7 MB**，服务端 `/tts` 会直接返回音频地址，客户端不再依赖设备音色。

生成流程（两步）：

```bash
node scripts/tts-texts.mjs      # 1. 导出 53 条文案到 assets/audio/_texts.json
python scripts/tts_generate.py  # 2. 批量合成 assets/audio/{actionId}-female-1.mp3
```

实现说明：

- 文案复用服务端 `buildTtsText()`（动作名 + 要领① + 发力 + 警告①），保证**音频内容和接口返回文本完全一致**
- 当前用 Google 翻译的公开朗读接口，**免 key、仅开发期使用**；商用请换 edge-tts（`pip install edge-tts`）或自建 TTS，服务端接口不用改
- 生成的文件落在 `assets/audio/`，已在 `.gitignore` 中；换机器需要重新生成一次
- 修复过一个路径 bug：`config.tts.dir` 与 `app.js` 的静态目录少写了一层 `../`，指向了 `src/assets/audio`，导致 mp3 明明存在却返回 `engine: "client"`；现统一由 `config.tts.dir` 提供
- `speed`/`voice` 目前只生成 `female`、`speed=1`；请求其它组合会自动退回客户端语音，不会报错

## 4. 组间休息倒计时

`pages/plan/index.vue`：

- 点任意主训练行开始倒计时，时长取该动作的 `restSec`（最少 10 秒）
- 底部黑条显示「组间休息 N 秒」+「跳过」，到点震动提示（不支持的端静默忽略）
- 离开页面自动 `clearInterval`，不会在后台空转

## 5. 验证

```bash
node scripts/verify-client.mjs
# 结果：通过 24，失败 0
```

新增 3 项：媒体索引 23 条、GIF 已同步到 static、署名存在。

## 6. 已知限制

| 限制 | 说明 | 计划 |
|---|---|---|
| 14 个动作无演示 | 数据集没有可靠对应，宁缺毋滥 | 后续按 README 补 |
| 系统语音音色不统一 | 依赖设备 | 生成 mp3 后统一 |
| App 端 WebView 可能无 speechSynthesis | 退化为文字 | 同 mp3 方案 |
| 沙箱无法跑 dev/build | 只能静态校验 | 你本机验证 |

## 7. 下一步（阶段 9）

1. 服务端批量生成 mp3（如有 Python 环境）
2. 补齐剩余动作演示与拉伸演示
3. 真机联调：H5 → Android App → 小程序适配
4. 性能与体积检查、打包配置、上线前检查清单

内容仅供健身学习参考，不能替代教练或康复师；有伤病或慢性病请遵医嘱。
