# 06 · 联调、打包与上线前检查

> 文件保存路径：`D:\DS_WorkArea\fit_muscle_trainer\docs\06_release_checklist.md`
> 版本：v0.1 · 2026-11-16
> 适用：阶段 9（真机联调 / 打包 / 上线准备）

## 1. 本阶段目标

1. 把「后端 + 前端 + 语音 + 演示素材」在真实设备上跑通
2. 明确 H5 / App / 小程序三种载体的打包方式与差异
3. 给出上线前必须逐项确认的清单
4. 标出**需要你本人操作**的部分（账号、证书、备案、审核）

## 2. 本地联调

### 2.1 启动顺序

```bash
# 终端 1：后端
cd D:\DS_WorkArea\fit_muscle_trainer\src\server
npm install          # 首次
npm start            # http://127.0.0.1:3000，/health 自检

# 终端 2：前端 H5
cd D:\DS_WorkArea\fit_muscle_trainer\src\client
npm install          # 首次
npm run dev:h5       # http://localhost:5173
```

前端 `vite.config.js` 已把 `/api` 代理到 `127.0.0.1:3000`，开发期不需要配 CORS。

### 2.2 真机调试（手机连同一 Wi-Fi）

1. 查电脑内网 IP：`ipconfig` → IPv4 地址（如 192.168.1.8）
2. 把 `src/client/src/config.js` 的 `API_BASE` 改成 `http://192.168.1.8:3000/api`
3. 后端 `PORT=3000` 且未被防火墙拦截
4. 手机浏览器打开 `http://192.168.1.8:5173`（Vite 需加 `--host`，或在 `vite.config.js` 设 `server.host: true`）

> 真机必须用局域网 IP，`localhost` 指向手机自己。

### 2.3 常见问题

| 现象 | 原因 | 处理 |
|---|---|---|
| 页面空、请求 404 | 后端没起 / 代理没生效 | 先访问 `http://127.0.0.1:3000/health` |
| 计划生成失败 | 无 Key 且 `AI_MOCK=0` | `.env` 设 `AI_MOCK=1` 或填 Key |
| 语音不响 | mp3 未生成 / 浏览器限制自动播放 | 跑 `python scripts/tts_generate.py`；播放必须由点击触发 |
| GIF 不显示 | 没跑 `sync-data` | `node scripts/sync-data.mjs` |
| 生成计划 429 | 触发限流 | 等 60 秒或调大 `RATE_LIMIT_PER_MIN` |

## 3. H5 部署

```bash
cd src\client
npm run build:h5      # 产物在 dist/build/h5
```

- 静态文件交给 Nginx / 任意静态服务器
- `/api` 反代到 Node 服务（8000/3000 均可）
- 必须上 HTTPS：浏览器语音、部分 API 在 http 下会被限制
- Nginx 关键配置：

```nginx
location /api/ { proxy_pass http://127.0.0.1:3000/api/; }
location /audio/ { proxy_pass http://127.0.0.1:3000/audio/; }
location / { root /var/www/musclefit; try_files $uri $uri/ /index.html; }
```

## 4. App 打包（Android / iOS）

### 4.1 前置

1. 安装 **HBuilderX**（本机还没有），用 DCloud 账号登录
2. `src/client/manifest.json` 填 `appid`（在 DCloud 开发者中心申请）
3. 准备图标（1024×1024）与启动图，放到 `src/client/src/static/`
4. 应用名称：MuscleFit；包名：如 `com.yourname.musclefit`

### 4.2 打包方式

| 方式 | 说明 | 适合 |
|---|---|---|
| HBuilderX 云打包 | 菜单「发行 → 原生App-云打包」，免费额度够用 | 首选，最省事 |
| 本地离线打包 | 需 Android Studio / Xcode | 有定制原生需求时 |

- Android 需要**自己的签名证书**（keystore），首次生成后妥善保存
- iOS 需要 Apple 开发者账号（**$99/年**）、证书、Provisioning Profile，且只能通过 App Store 或 TestFlight 分发
- 应用内不需要相机、定位、通讯录等敏感权限；若加了，隐私政策必须同步声明

### 4.3 App 端已知差异

- 语音：优先播服务端 mp3；`speechSynthesis` 在 Android WebView 可能不可用，已做降级
- 计划缓存用 `uni.setStorageSync`，卸载应用即清空
- 无账号体系，换机不迁移数据（符合「轻量化、无社交」定位）

## 5. 小程序（可选）

如果以后要编译小程序，先解决三件事：

1. **包体积**：主包上限 2MB，而 `assets/audio` 8.7MB + `assets/media/gifs` 2.6MB，**必须**把音频/动图放 CDN，或分包
2. **SVG 兼容**：小程序不支持内联 `<svg>`，需改成 `image` + 透明热区层（P2 任务，尚未做）
3. **域名白名单**：微信后台配置 `request` 合法域名（API）与 `downloadFile` 域名（mp3/gif），必须 HTTPS

> 当前版本定位是 **App 优先**，小程序作为后续可选项。

## 6. 后端部署

- Node.js ≥ 22（用到 `--env-file-if-exists` 与内置 fetch）
- 用 pm2 / systemd 守护，`NODE_ENV=production`
- `.env` 只放服务器，权限 600；`DEEPSEEK_API_KEY` 不要进 git
- 反向代理加 HTTPS；`cors` 只放行你的前端域名
- 数据是 `src/server/data/*.json`，定期备份；单机 JSON 适合当前用户量，量大再换库
- 健康检查：`GET /health` 返回数据规模与 `mode`，可接监控

## 7. 安全与合规

- [ ] **DeepSeek Key 曾在对话中明文出现，上线前务必到控制台重置**
- [ ] `.env`、`assets/audio/`、`src/client/static/` 均已被 `.gitignore` 排除
- [ ] 用户档案（身高体重伤病）属于个人信息：当前只存在本地或你自己的服务器，隐私政策要写明用途、存储位置、删除方式
- [ ] 每个页面/计划都有免责声明：AI 方案仅参考，不能替代教练/康复师，伤病与慢性病人群遵医嘱
- [ ] 内容来源标注：NSCA / ACE / 运动解剖学教材（见 `docs/muscle_knowledge_base.md`）
- [ ] 素材署名：图谱 MIT（HichamELBSI），演示 GIF © Gym visual — gymvisual.com
- [ ] 商店上架需要隐私政策链接与「用户数据收集说明」

## 8. 上线前检查清单

### 功能

- [ ] 图谱正/背 15 块肌肉均可点选，高亮正确
- [ ] 动作详情：要领、发力、错误、禁忌、演示 GIF 正常
- [ ] 播放条能出声、能停止，退出页面不残留
- [ ] 档案表单校验（身高/体重/年龄越界有中文提示）
- [ ] 计划生成：真实 AI 与 `AI_MOCK=1` 两种模式都通过 V1–V10
- [ ] 单日「换一天」、整体「重新生成」可用
- [ ] 组间休息倒计时到点提醒、可跳过
- [ ] 断网 / 后端挂掉时有可读错误提示，不白屏

### 数据

- [ ] 37 训练 + 16 拉伸数据无悬空引用
- [ ] 伤病 → 禁忌动作映射与 `docs/03_api.md` 一致
- [ ] 计划 JSON 含 `disclaimer` 与 `safetyNotes`

### 性能

- [ ] H5 首屏 < 3s（4G）
- [ ] App 包体：当前素材约 11MB，可接受；若要更小可把音频改为按需下载
- [ ] 图谱 SVG 渲染无明显卡顿

### 发布

- [ ] 后端已部署且 `/health` 正常
- [ ] 前端 `API_BASE` 指向正式域名
- [ ] 全站 HTTPS
- [ ] 版本号、应用名、图标、启动图无误
- [ ] 隐私政策与免责声明可访问

## 9. 我（Agent）做不了、必须你来的部分

| 事项 | 原因 |
|---|---|
| HBuilderX 云打包 / 本地构建 | 执行环境禁止子进程，跑不了 Vite 与打包链 |
| DCloud AppID、微信小程序 AppID | 需要你的账号实名 |
| Android 签名证书、iOS 证书与描述文件 | 需要你的开发者账号 |
| 服务器、域名、ICP 备案、HTTPS 证书 | 需要实名与付费资源 |
| 应用商店 / App Store 提交与审核 | 需要你的账号与主体资质 |
| DeepSeek Key 重置 | 只有你能登录控制台 |

这些都能在你本机或云控制台完成；代码侧已经准备好，不需要再改结构。

## 10. 回滚与监控

- 发布前打 git tag（如 `v1.0.0`），出问题 `git checkout` 回滚 + 重新构建
- 后端保留上一版 `dist`/代码目录，pm2 可快速切回
- 关注 `/health`、429 比例、AI 超时率（日志里搜 `AI_TIMEOUT`）
- 计划数据定期备份，避免 `data/*.json` 损坏
