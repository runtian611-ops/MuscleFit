# 07 · GitHub 托管与服务器部署

> 文件保存路径：`D:\DS_WorkArea\fit_muscle_trainer\docs\07_deploy_guide.md`
> 版本：v0.1 · 2026-11-16
> 适用：把当前版本推到 GitHub，并部署到一台 Linux 云服务器

## 1. 推送前确认（本机）

```bash
cd D:\DS_WorkArea\fit_muscle_trainer
git status          # 应为 clean
git log --oneline   # 应有 70e4a35 这一条
git tag             # 应有 v1.0.0-rc.1
```

仓库已初始化，当前分支 **main**，共 109 个文件、约 3.4 MB。

**这些内容不会进仓库（设计如此）：**

| 路径 | 原因 | 部署时怎么处理 |
|---|---|---|
| `.env` | 含 DeepSeek Key | 服务器上单独创建 |
| `assets/audio/` | 53 条 mp3 共 8.7 MB | 本机上传到服务器，或在服务器重新生成 |
| `src/client/static/`、`src/client/src/data/` | 构建前由脚本生成 | 构建时 `npm run data` 自动生成 |
| `node_modules/`、`dist/` | 依赖与产物 | 各自 `npm install` / 构建 |

## 2. 在 GitHub 创建仓库

1. 打开 https://github.com/new
2. **Repository name**：`musclefit`（或 `MuscleFit`）
3. **Description**：`轻量化肌肉解剖健身助手 · uni-app + Node`
4. 可见性：建议 **Private**（后期要开源再改）
5. **不要**勾选 Add README / .gitignore / license（本地已有，勾了会冲突）
6. 点 **Create repository**

建好后页面会给两种地址：

- HTTPS：`https://github.com/<你的用户名>/musclefit.git`
- SSH：`git@github.com:<你的用户名>/musclefit.git`

## 3. 关联远端并推送（二选一）

### 方式 A：HTTPS + 个人访问令牌（Windows 最省事）

1. GitHub 右上角头像 → Settings → Developer settings → Personal access tokens → **Tokens (classic)** → Generate new token
2. 勾选 **repo** 权限，有效期建议 90 天，生成后**立刻复制**（只显示一次）
3. 执行：

```bash
cd D:\DS_WorkArea\fit_muscle_trainer
git remote add origin https://github.com/<你的用户名>/musclefit.git
git push -u origin main
git push origin --tags
```

4. 弹出登录框时：用户名填 GitHub 用户名，**密码位置粘贴令牌**（不是账号密码）
5. Windows 凭据管理器会记住，之后不用再输

### 方式 B：SSH 密钥（长期推荐）

```bash
ssh-keygen -t ed25519 -C "your@email.com"      # 一路回车
cat ~/.ssh/id_ed25519.pub                       # 复制输出
```

把公钥粘到 GitHub → Settings → SSH and GPG keys → New SSH key，然后：

```bash
git remote add origin git@github.com:<你的用户名>/musclefit.git
git push -u origin main
git push origin --tags
```

首次连接问 `Are you sure you want to continue connecting?` 输入 `yes`。

### 验证

```bash
git remote -v
git ls-remote --tags origin      # 能看到 v1.0.0-rc.1 即成功
```

> 如果 `git push` 报 `remote: Support for password authentication was removed`，说明你填的是账号密码，不是令牌。

## 4. 服务器准备（以 Ubuntu 22.04 为例）

```bash
# 1. 基础环境
sudo apt update && sudo apt install -y nginx git
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v      # 需 ≥ 22

# 2. 拉代码（私有仓库需先在服务器配 SSH key 或改用令牌）
sudo mkdir -p /srv && cd /srv
sudo git clone https://github.com/<你的用户名>/musclefit.git
sudo chown -R $USER:$USER /srv/musclefit
cd /srv/musclefit
```

### 4.1 后端配置

```bash
cd /srv/musclefit/src/server
cp .env.example .env
nano .env
```

`.env` 关键项：

```ini
NODE_ENV=production
PORT=3000
DEEPSEEK_API_KEY=sk-你的新Key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
AI_MOCK=0
TTS_ENGINE=edge
TTS_VOICE=female
RATE_LIMIT_PER_MIN=20
```

```bash
npm install --omit=dev
node src/server.js      # 前台试跑，Ctrl+C 退出
curl http://127.0.0.1:3000/health
```

### 4.2 语音文件（关键）

`assets/audio/` 不在仓库里，直接 clone 下来是没有 mp3 的，接口会退回客户端语音。两种补法：

**推荐：从本机上传（稳定，不依赖服务器能否访问 Google）**

```powershell
# Windows PowerShell，在本机执行
scp -r D:\DS_WorkArea\fit_muscle_trainer\assets\audio user@服务器IP:/srv/musclefit/assets/
```

**备选：在服务器生成**（需要服务器能访问 Google，国内机房通常不行）

```bash
cd /srv/musclefit
node scripts/tts-texts.mjs
python3 scripts/tts_generate.py
```

验证：`curl "http://127.0.0.1:3000/tts?actionId=bw-push-up"` 应返回 `"engine":"edge"`。

### 4.3 前端构建

```bash
cd /srv/musclefit/src/client
npm install
npm run build:h5          # 产物 dist/build/h5
ls dist/build/h5          # 应看到 index.html 与 static/
```

构建前会自动执行 `sync-data`，把数据与 GIF 同步进 `src/client/static/`，无需手工处理。

## 5. 进程守护

### pm2（简单）

```bash
sudo npm i -g pm2
cd /srv/musclefit/src/server
pm2 start node --name musclefit-api -- --env-file-if-exists=.env src/server.js
pm2 save
pm2 startup        # 按提示执行它输出的那行 sudo 命令
pm2 logs musclefit-api
```

### systemd（不装额外包）

`/etc/systemd/system/musclefit.service`：

```ini
[Unit]
Description=MuscleFit API
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/srv/musclefit/src/server
EnvironmentFile=/srv/musclefit/src/server/.env
ExecStart=/usr/bin/node src/server.js
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now musclefit
sudo journalctl -u musclefit -f
```

## 6. Nginx 与 HTTPS

`/etc/nginx/sites-available/musclefit`：

```nginx
server {
  listen 80;
  server_name your-domain.com;
  root /srv/musclefit/src/client/dist/build/h5;
  index index.html;

  location /api/ {
    proxy_pass http://127.0.0.1:3000/api/;
    proxy_set_header Host $host;
  }
  location /audio/ {
    proxy_pass http://127.0.0.1:3000/audio/;
  }
  location / {
    try_files $uri $uri/ /index.html;
  }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/musclefit /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# HTTPS（域名已解析到本机才有效）
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

> **中国大陆服务器**：绑定域名需要 ICP 备案，未备案 80/443 会被拦截。
> 只想自己用：可以先不绑域名，直接 `http://服务器IP`（注意浏览器语音在 http 下可能受限）。

## 7. App / 小程序指向线上

打包前把 `src/client/src/config.js` 改成：

```js
export const API_BASE = 'https://your-domain.com/api';
```

App 的音频地址会自动拼成 `https://your-domain.com/audio/...`（已实现 `assetUrl()`），无需额外配置。

小程序还需在微信后台把 `your-domain.com` 加入 request 与 downloadFile 合法域名。

## 8. 更新发布流程

```bash
# 本机
git add -A && git commit -m "feat: xxx"
git push

# 服务器
cd /srv/musclefit && git pull
cd src/server && npm install --omit=dev && pm2 restart musclefit-api
cd ../client && npm install && npm run build:h5
sudo systemctl reload nginx    # 静态文件一般不用，刷新缓存即可
```

## 9. 上线前检查

- [ ] `/health` 返回 `mode: "ai"`，数据规模 15/53
- [ ] `/tts?...` 返回 `engine: "edge"`，音频能播放
- [ ] 前端 `API_BASE` 指向正式域名，全站 HTTPS
- [ ] DeepSeek Key 已重置，`.env` 未提交
- [ ] 隐私政策与免责声明可访问
- [ ] 服务器防火墙只开 22 / 80 / 443
- [ ] `data/*.json` 有备份策略

## 10. 我（Agent）做不到的部分

| 事项 | 原因 |
|---|---|
| 在你的 GitHub 账号下创建仓库 | 需要你的账号 |
| 执行 `git push` | 需要你的令牌/SSH 私钥 |
| 购买/配置服务器、域名备案 | 需要实名与付费 |
| 安装 HBuilderX、云打包、上架 | 需要本机 GUI 与开发者账号 |

前三项你按本文操作即可；如果卡在某一步，把报错原文发我，我按错误信息定位。
