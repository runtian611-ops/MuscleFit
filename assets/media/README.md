# 动作演示媒体

## 目录约定

```
assets/media/gifs/{我们的动作 id}.gif     # 源文件（入库，约 2 MB）
src/client/static/media/                  # 同步副本（构建产物，不入库）
```

同步命令：`node scripts/sync-data.mjs`（会把 `assets/media/gifs/*.gif` 复制到客户端 static 目录）。

## 来源与授权

- 仓库：[hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset)（23.8k stars）
- 数据（JSON、动作名、肌群、器械）：**MIT License**
- 媒体（GIF、缩略图）：**© Gym visual — https://gymvisual.com/**，按其授权在 **180×180** 分辨率下分发，使用时必须保留署名
- 本项目索引文件里已写入署名：`src/shared/data/media.json` 的 `_attribution` 字段，客户端详情页也展示该署名

> 不要把 GIF 放大后二次分发，也不要去掉署名。商用前请自行到 gymvisual.com 确认授权范围。

## 已收录（29 / 37 个训练动作）

| 我们的动作 id | 数据集动作名 |
|---|---|
| bw-push-up | push-up |
| db-bench-press | dumbbell bench press |
| bb-bench-press | barbell bench press |
| cable-fly | cable upper chest crossovers |
| bw-pull-up | pull-up |
| cable-lat-pulldown | cable lat pulldown full range of motion |
| db-row | dumbbell bent over row |
| bb-row | barbell bent over row |
| cable-seated-row | cable seated row |
| db-reverse-fly | dumbbell reverse fly |
| db-shoulder-press | dumbbell seated shoulder press |
| db-lateral-raise | dumbbell lateral raise |
| db-curl | dumbbell biceps curl |
| db-hammer-curl | dumbbell hammer curl |
| cable-triceps-pushdown | cable triceps pushdown (v-bar) |
| bw-hanging-leg-raise | hanging leg raise |
| bw-dead-bug | dead bug |
| bb-rdl | barbell romanian deadlift |
| bb-deadlift | barbell deadlift |
| bw-glute-bridge | low glute bridge on floor |
| bw-inverted-row | inverted row |
| bw-bench-dip | bench dip (knees bent) |
| machine-leg-press | sled 45° leg press |
| bw-crunch | crunch floor |
| bb-back-squat | barbell full squat |
| machine-calf-raise | lever standing calf raise |
| bw-calf-raise | bodyweight standing calf raise |
| db-overhead-triceps-ext | dumbbell seated triceps extension |
| bw-split-squat | split squats |

## 尚未覆盖（8 个）

`bb-hip-thrust`、`db-bulgarian-split-squat`、`band-face-pull`、`band-external-rotation`、`band-lateral-walk`、`bw-plank`、`bw-squat`、`bw-superman`

原因：数据集里没有同名或同动作的条目（或名称差异过大，不敢硬套）。前端在缺素材时自动显示灰色人形占位，不影响功能。

## 如何补充一个 GIF

1. 在数据集 `data/exercises.json` 里搜英文动作名（如 `plank`），记下它的 `gif_url`（形如 `videos/0499-bZGHsAZ.gif`）
2. 下载到本地并改名：

```bash
python -c "
import urllib.request
u='https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0499-bZGHsAZ.gif'
open('assets/media/gifs/bw-inverted-row.gif','wb').write(urllib.request.urlopen(u, timeout=30).read())
"
```

3. 在 `scripts/build-media.mjs` 的 `MAP` 里加上 `'我们的动作id': '数据集动作名'`
4. 依次运行：

```bash
node scripts/build-media.mjs
node scripts/sync-data.mjs
node scripts/verify-client.mjs
```

## 语音

语音不走这里，见 `docs/05_media_tts.md` 和 `src/client/src/utils/speech.js`：优先播放服务端预生成的 mp3，没有音频时用浏览器/系统语音朗读同一段文案。
