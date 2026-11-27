# 08 · 后续待办与免费服务器部署方案

> 文件保存路径：`D:\DS_WorkArea\fit_muscle_trainer\docs\08_next_steps.md`
> 版本：v1.0 · 2026-11-16
> 性质：路线图 + 操作手册。当前**只做文档，不执行**；按本文件逐步推进即可。

---

## 0. 一句话总览

代码已上 GitHub（`runtian611-ops/MuscleFit`，main + tag `v1.0.0-rc.1`）。接下来还剩四件事：

1. **真机联调**（本机跑通 H5，解决沙箱里跑不了的构建）
2. **打包**（H5 → App → 小程序）
3. **部署上线**（选服务器、备案、HTTPS）
4. **素材/语音商用化收尾**（补 8 个 GIF、替换开发期语音）

---

## 1. 剩余开发事项（按优先级）

| 序 | 事项 | 说明 | 状态 |
|---|---|---|---|
| 1 | 真机/本机联调 | 本环境不能跑 Vite，需你在自己电脑 `npm run dev:h5` 验证 5 个页面与接口 | 待你操作 |
| 2 | 补 8 个动作 GIF | bb-hip-thrust、db-bulgarian-split-squat、band-face-pull、band-external-rotation、band-lateral-walk、bw-plank、bw-squat、bw-superman | 未覆盖 |
| 3 | 语音商用化 | 当前 53 条 mp3 由公开朗读接口生成，**商用需替换**为 edge-tts 或自建 TTS | 待替换 |
| 4 | H5 打包 | `npm run build:h5` 出静态产物 | 待构建 |
| 5 | App 打包 | HBuilderX 云打包（需 AppID + 证书） | 待打包 |
| 6 | 小程序编译 | 需小程序 AppID、配置 request 合法域名 | 待配置 |
| 7 | 服务器部署 | 见下文第 3–6 节 | 待部署 |
| 8 | 数据持久化 | 当前用 JSON 文件存档案/计划，免费无盘服务会丢数据（见 §3.3） | 待决策 |

---

## 2. 免费/低价服务器怎么选（阿里 / 腾讯 / 华为 / 百度 / 海外）

### 2.1 一句话结论

- **目标是中国大陆 App / 小程序上线 → 选阿里云或腾讯云的「轻量应用服务器」**，新用户有低价/试用，备案免费但要走一遍。
- **只是先跑个 H5 给朋友看、不想备案 → 选海外免费 PaaS（Render / Railway）**，但要接受「免费实例会休眠、无持久磁盘」两个代价。
- 华为云、百度智能云可用但「轻量 + 新用户」优惠力度和社区教程不如阿里/腾讯，作为备选。

### 2.2 对比表（以各官网实时活动为准，金额为常见区间）

| 平台 | 类型 | 免费/试用 | 常态低价 | 备案 | 适合 |
|---|---|---|---|---|---|
| **阿里云** | 轻量应用服务器 / ECS | 新用户 ECS 免费试用（通常 1~3 个月，2 核 2G 档）；学生机约百元/年 | 轻量 2 核 2G ≈ 99 元/年（活动价） | 需 | **首选**（教程最多、控制台成熟） |
| **腾讯云** | 轻量应用服务器 | 新用户轻量低价、有免费试用 | 2 核 2G 活动价与阿里相当 | 需 | 次选（镜像/文档全） |
| **华为云** | 云耀 HECS | 新用户有免费试用 | 略高于阿里/腾讯 | 需 | 备选 |
| **百度智能云** | BCC / 轻量 | 新用户优惠较少 | 一般 | 需 | 备选 |
| **Render** | Web Service（托管 Node） | 免费层（会休眠 15 分钟无请求后） | 免费起步，升级 $7/月 | **免备案** | H5 快速验证 |
| **Railway** | 托管服务 | 免费额度（按月计） | 免费额度用完后按量 | **免备案** | H5 快速验证 |
| **Vercel / Netlify** | 纯前端静态托管 | 免费 | 免费 | **免备案** | 只放 H5 静态页，**不能跑本后端** |

> ⚠️ 以上价格/试用随平台活动变动，最终以官网当天页面为准。本表只给选型方向，不构成价格承诺。

### 2.3 两个必须知道的坑

1. **国内云绑定域名必须 ICP 备案**（免费，但需实名 + 2~4 周）。用 IP + 端口直连可先调试，但小程序/App 正式上线要求已备案域名 + HTTPS。
2. **本项目的后端是有状态的**：用户档案、训练计划存 JSON 文件（`src/server/data/`）。Render/Railway 免费层**磁盘不持久**，重启就丢；国内轻量服务器有真实磁盘，没这个问题。若走免费 PaaS，需先把存储换成 SQLite 文件（仍受磁盘影响）或云对象存储，这是一次小改造。

---

## 3. 路线 A：国内云轻量服务器（推荐，正式上线用）

以 **阿里云轻量应用服务器（Ubuntu 22.04）** 为例，腾讯云步骤基本一致。

### 3.1 购买与登录

1. 注册/实名阿里云账号 → 搜「轻量应用服务器」→ 选新用户活动款（2 核 2G 起步）。
2. 地域选离用户近的（如华东/华南）；镜像选 **Ubuntu 22.04**（不要选带面板的）。
3. 购买后到控制台，点服务器 → 远程连接（网页终端即可，不必装 SSH 客户端）。
4. 首次登录用户 `root`，改一个强密码；记录公网 IP。

### 3.2 装环境（网页终端里逐条粘贴）

```bash
# 1. 基础
sudo apt update && sudo apt install -y nginx git curl

# 2. Node 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v          # 确认 ≥ 22

# 3. 拉代码（公开仓库直接用 https）
sudo mkdir -p /srv && cd /srv
sudo git clone https://github.com/runtian611-ops/MuscleFit.git
sudo chown -R $USER:$USER /srv/MuscleFit
cd /srv/MuscleFit
```

### 3.3 后端配置

```bash
cd /srv/MuscleFit/src/server
cp .env.example .env
nano .env        # 粘贴新 Key，NODE_ENV=production，AI_MOCK=0
```

```bash
npm install --omit=dev
node src/server.js            # 前台试跑
# 另开一个终端：
curl http://127.0.0.1:3000/health
```

### 3.4 传语音文件（关键）

仓库不含 `assets/audio/`（53 条 mp3 被 git 忽略）。在你**本机 PowerShell** 执行：

```powershell
scp -r D:\DS_WorkArea\fit_muscle_trainer\assets\audio root@服务器IP:/srv/MuscleFit/assets/
```

验证：`curl "http://127.0.0.1:3000/tts?actionId=bw-push-up"` 应返回 `"engine":"edge"`。

### 3.5 前端构建 + Nginx

```bash
cd /srv/MuscleFit/src/client
npm install
npm run build:h5            # 产物 dist/build/h5
```

Nginx 配置 `/etc/nginx/sites-available/musclefit`：

```nginx
server {
  listen 80;
  server_name 你的域名或IP;

  root /srv/MuscleFit/src/client/dist/build/h5;
  index index.html;

  location /api/ { proxy_pass http://127.0.0.1:3000; }
  location /audio/ { proxy_pass http://127.0.0.1:3000; }
  location / { try_files $uri $uri/ /index.html; }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/musclefit /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 3.6 进程守护（pm2）

```bash
sudo npm i -g pm2
cd /srv/MuscleFit/src/server
pm2 start node --name musclefit-api -- --env-file-if-exists=.env src/server.js
pm2 save && pm2 startup
```

### 3.7 域名 + 备案 + HTTPS（上线必须）

1. 在云厂商买域名（`.com` / `.cn` 均可，几十元/年）。
2. 在云厂商做 **ICP 备案**（免费，实名 + 2~4 周）。
3. 备案通过后把域名解析到服务器公网 IP（A 记录）。
4. 用 certbot 一键 HTTPS：

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d 你的域名
```

---

## 4. 路线 B：海外免费 PaaS（不备案，快速验证 H5）

> 只用于快速演示，**数据会因休眠/重建丢失**，正式上线请回路线 A。

### 4.1 Render 部署 Node 后端

1. 注册 https://render.com → New → Web Service。
2. 连接 GitHub 仓库 `runtian611-ops/MuscleFit`。
3. 关键配置：

| 项 | 值 |
|---|---|
| Root Directory | `src/server` |
| Build Command | `npm install` |
| Start Command | `node src/server.js` |
| Environment | 加 `AI_MOCK=1`（没有 Key 时）或 `DEEPSEEK_API_KEY=...` |

4. 部署后得到 `https://xxx.onrender.com`，接口路径为 `https://xxx.onrender.com/api/health`。

### 4.2 前端放 Vercel / Netlify

- 前端是 uni-app H5，构建产物是静态文件；可单独部署到 Vercel / Netlify。
- 需把 `src/config.js` 的 `API_BASE` 改成 Render 的完整域名（跨域需后端 `cors` 放行，已启用）。
- 语音 mp3 在免费层没有持久盘，只能退回客户端 speechSynthesis（浏览器语音），体验打折。

### 4.3 这条路线的两个提醒

1. Render 免费实例 **15 分钟无请求会休眠**，下次访问要冷启动几十秒。
2. JSON 存储会丢 → 若要长期用，先把 `src/server/src/lib/storage.js` 换成 SQLite 或对象存储。

---

## 5. App / 小程序打包要点

| 目标 | 前置 | 关键操作 |
|---|---|---|
| H5 | 无 | `npm run build:h5` |
| App（Android） | HBuilderX + AppID | HBuilderX 导入 `src/client` → 云打包（Android 免证书可测试） |
| App（iOS） | Apple 开发者账号（$99/年） | 需证书 + 描述文件，上架需审核 |
| 微信小程序 | 小程序 AppID | 配置 `request` 合法域名（已备案 HTTPS），后端域名加入白名单 |

> App/小程序里 `API_BASE` 要改成公网域名（见 `src/config.js` 注释）；不能用 `localhost`。

---

## 6. 上线前安全清单（照抄自 06，部署时逐项打钩）

- [ ] `.env` 只在服务器，未入库、未外泄
- [ ] DeepSeek Key 已重建（旧的对话里出现过，作废）
- [ ] 已备案域名 + HTTPS
- [ ] 限流 `RATE_LIMIT_PER_MIN` 设为合理值（正式 20）
- [ ] 53 条 mp3 已替换为可商用来源
- [ ] 每个页面免责声明仍显示
- [ ] 用真机完整走一遍：选肌肉 → 看动作 → 播报 → 生成计划 → 组间休息

---

## 7. 建议推进顺序

1. **你本机**：跑通 H5 + 后端（§1 第 1 项），先确认功能无误。
2. 补 8 个 GIF、替换语音（可并行，不阻塞）。
3. 买国内轻量服务器 → 路线 A 部署 → 备案域名 → HTTPS。
4. 真机/App/小程序打包 + 域名白名单。
5. 上线前安全清单逐项过。

> 我需要你做的（本 Agent 无法替你操作的部分）：买服务器、实名/备案、买域名、AppID/证书、小程序审核、Apple 账号。其余（代码、脚本、Nginx 配置、部署命令）都可交给我。
