# MuscleFit · 项目索引与快速开始

> 文件保存路径：`D:\DS_WorkArea\fit_muscle_trainer\docs\00_index.md`
> 版本：v2.0 · 2026-11-17

轻量化的肌肉解剖健身助手：点人体图选肌肉 → 看对应训练/拉伸动作 → 读要领与禁忌 → 按身体情况生成训练计划 → 语音播报动作要点。
**不做**社交、打卡社区、排行榜、商城、直播。

## 1. 一分钟跑起来

```bash
# 后端（Node ≥ 22）
cd src\server
npm install
copy .env.example .env     # 填入 DEEPSEEK_API_KEY；没有 Key 就把 AI_MOCK 改成 1
npm start                  # http://127.0.0.1:3000/health

# 前端 H5
cd ..\client
npm install
npm run dev:h5             # http://localhost:5173
```

没有 Key 也能完整体验：设置 `AI_MOCK=1`，计划走本地规则引擎，接口结构与真实 AI 完全一致。

## 2. 目录结构

```
fit_muscle_trainer/
├─ docs/                  所有 Markdown 文档（本文件是入口）
├─ src/
│  ├─ shared/data/        肌肉 / 动作 / 媒体索引（单一数据源）
│  ├─ server/             Node 22 + Express 后端
│  └─ client/             uni-app（Vue 3 + Vite）前端
├─ assets/
│  ├─ anatomy/            正/背 SVG 与高清预览
│  ├─ media/gifs/         29 个动作演示 GIF
│  ├─ audio/              53 条语音 mp3（git 忽略，可重新生成）│  ├─ vendor/             第三方素材原始文件与授权
│  └─ mock/               UI 设计稿与截图
└─ scripts/               数据同步、校验、图谱与素材生成
```

文档与代码严格分离，所有 `.md` 都在 `docs/`。

## 3. 常用脚本

| 命令 | 作用 |
|---|---|
| `npm run verify` | 客户端静态校验（页面、SFC 编译、数据引用、媒体） |
| `npm run smoke` | 后端冒烟测试（47 项，含音频可下载、支付、长周期） |
| `npm run data` | 把 shared 数据与 GIF 同步进客户端 |
| `npm run anatomy` | 重新生成正/背 SVG 预览 |
| `node scripts/tts-texts.mjs` + `python scripts/tts_generate.py` | 重新生成 53 条语音 |

## 4. 文档地图

| 文档 | 内容 |
|---|---|
| [01_project_prd.md](01_project_prd.md) | 产品定位、痛点、功能与非需求、页面流程、技术选型、风险 |
| [muscle_knowledge_base.md](muscle_knowledge_base.md) | 15 块肌肉解剖与训练/拉伸要点、来源分级（NSCA/ACE/教材） |
| [action_library.md](action_library.md) | 61 个训练动作 + 19 个拉伸动作的完整库（含进阶阶梯、发力感受、自检点） |
| [02_architecture.md](02_architecture.md) | 前后端结构、数据流、Mock 模式 |
| [03_api.md](03_api.md) | 20 个接口、计划 JSON Schema、V1–V10 校验规则、伤病映射、训练记录、支付 |
| [04_frontend.md](04_frontend.md) | 页面与交互、图谱热区、Keep 风设计令牌、验证方式 |
| [05_media_tts.md](05_media_tts.md) | 演示素材来源与授权、语音三级降级、组间休息 |
| [06_release_checklist.md](06_release_checklist.md) | 联调、H5/App/小程序打包、上线前逐项清单 |
| [07_deploy_guide.md](07_deploy_guide.md) | GitHub 建仓与推送、服务器部署、Nginx/HTTPS、更新流程 |
| [08_next_steps.md](08_next_steps.md) | 剩余待办 + 免费服务器选型（阿里/腾讯/华为/百度/海外）与分步操作 |
| [09_optimization_roadmap.md](09_optimization_roadmap.md) | v2 优化路线：视觉去 AI 感、肌束级图谱、动作阶梯、日程页、登录付费 |
| [10_architecture_v2.md](10_architecture_v2.md) | 商用级架构 v2：分层、设计令牌、动效基建、组件库决策、数据与后端扩展点、ADR |

## 5. 当前状态

| 模块 | 状态 |
|---|---|
| 后端 | 完成：20 接口、计划引擎、V1–V10 校验、Mock 降级、限流、TTS、训练记录、长周期、登录、支付（真机收银台待凭证） |
| 图谱 | 完成：MIT 真实解剖 SVG，正/背 15 块肌肉可点选 + 肌束拆分（大白话/触诊/几块） |
| 页面 | 完成：首页（轮播/动效）、图谱、动作详情（进阶路线）、计划（周条+月历）、档案（账号+进阶包）、共 5 页 |
| 素材 | 29/61 动作演示 GIF、53 条语音 mp3、80 动作（61 力量+19 拉伸） |
| 校验 | 客户端 34 项、后端 47 项，全部通过 |
| 真机 | **未验证**：本环境不能运行 Vite / 打包，需你本机跑 |

## 6. 授权与免责

- 人体图谱：MIT © HichamELBSI/react-native-body-highlighter，原文见 `assets/vendor/LICENSE-body-highlighter.txt`
- 动作演示：数据 MIT © hasaneyldrm/exercises-dataset；媒体 © [Gym visual](https://gymvisual.com/)，按其许可在 180×180 下署名分发
- 语音：开发期由公开朗读接口生成，**商用请替换**为 edge-tts 或自建 TTS
- 内容参考 NSCA、ACE 与运动解剖学教材；**仅供健身学习参考，不能替代教练或康复师；有骨关节损伤或慢性病请遵医嘱**
