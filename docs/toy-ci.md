# 发布到 B站 Toy（CI）

`psychology` 是 Nuxt 4 应用，B站 Toy 只托管**纯静态包**（`index.html` + 同目录资源）。
本仓库用 [toy CLI](https://www.bilibili.com/toy) 把 `.output/public` 推上去，工作流是
`.github/workflows/toy-publish.yml`。

## 为什么 CI 只做 update，不做 create

CI 用的是 **Deploy Token**（环境变量 `TOY_SESSION_TOKEN`），一个凭证只绑定一个已存在的 Toy，
权限只有「查询 / 预览 / 更新」：

- 不能新建或删除 Toy
- 不能读你的其它 Toy
- 不能改可见性 / 访问密码 / 仅 App 内访问

所以 **首次发布必须在本地手动做一次**，CI 之后只负责更新这个 Toy 的包体。
频控按「作者 + 绑定 Toy」计：查询 120 次/分钟、预览 10 次/分钟、更新 5 次/10 分钟且 30 次/天；
同一个包体 24 小时内重复更新只算一次提交。

## 一次性准备

### 1. 本地构建 + 首次创建

Toy 挂在 `https://www.bilibili.com/toy/<slug>/` 下，资源前缀必须按这个子路径生成，
否则 `/_nuxt/*.js` 会 404：

```bash
pnpm install
NUXT_APP_BASE_URL=/toy/psychology/ \
NUXT_PUBLIC_INTERNAL_API_BASE=https://pt.cldery.com \
NUXT_PUBLIC_CLOUDERY_API_BASE=https://api.cloudery.cn \
NUXT_PUBLIC_TOY_MODE=1 \
pnpm generate

# 只生成预览链接，确认无误后再加 --yes 提审
toy create .output/public \
  --slug psychology \
  --title "心灵驿站" \
  --category TEST \
  --theme dark \
  --visibility link-only
```

- `--category TEST`：这是量表/测评类工具，不用 `GAME`。
- `--visibility link-only`：首版不建议直接 `public`，确认线上可用后再放开。
- 本作品没有自由绘制画布，因此不需要 `--watermark`；若以后加了画板功能，必须加。
- 创建成功后记下数字 `id`，以及线上地址里的 `<slug>`。

### 1.1 静态包怎么调 API

`NUXT_PUBLIC_INTERNAL_API_BASE` 把页面里原先同源的 `/api/*`（题库、`/api/submit` 评分、
内部测试鉴权）改写成绝对地址，指向仍在运行 Nitro 的站点。默认留空 = 同源，`pt.cldery.com`
线上行为不变；只有 Toy 构建时才设。

服务端 `server/middleware/cors.ts` 负责放行：`https://www.bilibili.com` 与
`https://www.bilibilitoy.com` 始终放行（Toy 内容实际跑在后者 iframe 里，请求 Origin 是后者；
部署环境即使只配了前者的 `NUXT_CORS_ALLOWED_ORIGINS` 也不会把后者挤掉）；
`NUXT_CORS_ALLOWED_ORIGINS` 只用于追加其它来源（逗号分隔，支持 `*` 通配，如 `https://*.cloudery.cn`）。
它不发 `Access-Control-Allow-Credentials`，跨站请求不带本站登录态。

上线前后都建议直接验一次真实响应头：

```bash
curl -si -X OPTIONS https://pt.cldery.com/api/submit \
  -H 'Origin: https://www.bilibilitoy.com' \
  -H 'Access-Control-Request-Method: POST' | head -20
# 期望 HTTP 204 + Access-Control-Allow-Origin: https://www.bilibilitoy.com
```

### 1.2 Toy 模式（审核不允许站外跳转）

`NUXT_PUBLIC_TOY_MODE=1` 是 Toy 包专用的裁剪开关，普通线上构建不设、行为不变：

- `/about`、`/resources`、`/privacy` 保留：站外 `<a>` 换成纯文本（`AppLink` 组件），
  资源页的 `window.open` 卡片不再可点，页脚 `mailto:` 改纯文本，致谢头像改用
  `public/avatars/` 本地文件（qiyi / yunzhu / anonusal，不再请求 qlogo 外链）；
- 不生成依赖外部身份中心跳转的 `/login`、`/account`、`/admin`、`/exam`；
- 导航栏「登录」在 Toy 模式下改走 `toy.getUserProfile()`：显示 B站昵称/头像，
  只把昵称、头像和 Toy 内假名（`toyOpenId`）存本机，不获取 UID/令牌；
- 云同步仍关闭（B站身份不能用于云术身份中心的会话）；结果页 AI 解读保留，
  走 ClouderyApi（需要其 CORS 放行 Toy 来源）。
- 每页注入 B站 Toy SDK；结果页保存备注前先调 `toy.checkInputSafety`，
  只有明确 `passed` 才写回本机，`rejected` / `unavailable` 都拒绝保存。
- AI 解读在 Toy 下加了两道闸门：
  - **三联解锁**：对 `NUXT_PUBLIC_TOY_UNLOCK_BVID`（默认 `BV1yuY96rEnz`，心灵驿站介绍视频）
    完成点赞 + 投币（≥1）+ 收藏，才显示生成按钮；未解锁时提供「去视频页一键三连」与
    「我已完成，刷新状态」。
  - **每日次数**：默认 `NUXT_PUBLIC_AI_DAILY_LIMIT=3`，按「本机 + 当前 Toy 身份」记在
    `localStorage`，服务端 `engine=local` 的兜底不计次；服务端仍有 8 次/300 秒/IP 硬限流。
    普通站点不启用这两道闸门。
- Toy 内的模型调用走 **B站托管 AI**（`toy.llmChat`），不再请求 ClouderyApi：
  需要在发布平台「AI 接口」里添加 API Key 并把本 Toy 加入开放名单，
  平台侧还能设「每位玩家每分钟次数 / 每天总次数」。没配 Key 时界面会提示
  「平台 AI 尚未配置 API Key」，不会静默退回 ClouderyApi。普通站点仍走 ClouderyApi。
  - 平台限流建议：**每位玩家 1 次/分钟**（最多 2），每天总次数按预算设；前端每日 3 次是
    另一层闸门。`llmChat` 要求 B站 登录态，未登录会返回「未登录」，界面会提示先登录。
- B站 Toy 托管不会把 `/toy/<slug>/*` 回退到 `index.html`，直接点 `<NuxtLink>` 会整页加载到
  B站 404。Toy 模式用 `app/plugins/toy-router-links.client.ts` 在捕获阶段接管站内链接，
  统一走 Vue Router 的 `push`，保证关于/资源/隐私/历史等页面能正常切换。
- B站 Toy 的实际版本目录是 `/toy/<slug>/<toy-id>-v<version>/`，而 Nuxt 默认把
  `_nuxt/*`、`_payload.json` 写成绝对前缀 `/toy/<slug>/...`，会 404 到版本目录外。
  `scripts/toy-relative-assets.mjs` 在构建后把资源/载荷改成相对路径，并在 Nuxt 配置脚本后
  把 `app.baseURL` 改成当前版本目录；工作流预检会确认这两处都生效。

首版提审被驳回的回执是「包含站外跳转链接」，原因就是关于页的 GitHub/QQ空间/B站/爱发电外链、
资源页的 `window.open` 外链和页脚 `mailto:`。工作流的包体预检会扫描所有生成的 HTML，
发现 `<a href="http...">` 或 `mailto:` 直接失败。

第二版（v156484）被驳回的回执是「未接入玩家输入内容检测 SDK」：Toy 模式已接入
`toy-sdk.js` 并在备注保存时调用 `checkInputSafety`；工作流预检会确认 SDK 脚本已注入，
未注入直接失败。

### 2. 签发 Deploy Token

```bash
toy token create <toy-id> --name github-actions --days 90
```

token 只在创建时完整显示一次，立刻存进仓库 Secret。有效期最长 90 天，过期重新签发即可
（`toy token list` 可查到期时间，`toy token revoke <id>` 可立即吊销）。

### 3. 配 GitHub

| 类型 | 名称 | 值 |
| --- | --- | --- |
| Secret | `TOY_SESSION_TOKEN` | 上一步签发的 Deploy Token |
| Variable | `TOY_ID` | Toy 的数字 id（如 `2596186107904`） |
| Variable | `TOY_SLUG` | 线上子路径，如 `psychology`（构建时拼成 `/toy/psychology/`） |
| Variable（可选） | `TOY_API_BASE` | 回源 API 基址，默认 `https://pt.cldery.com` |
| Variable（可选） | `CLOUDERY_API_BASE` | ClouderyApi 基址，默认 `https://api.cloudery.cn` |

`TOY_ID` / `TOY_SLUG` 写错会在「校验配置」步骤直接失败，不会误更新别的 Toy。

## 触发方式

- **push tag** `toy-v*`：构建 → 预检 → 上传并提交审核。
- **手动运行**（Actions → Toy Publish → Run workflow）：`submit=false` 只上传生成预览链接，
  不提审，适合先看线上效果。仓库里有预览链接保留在运行摘要和 `toy-result` artifact 里。

想每次 push `main` 都自动发布，把工作流里 `push.branches: [main]` 的注释取消即可；注意提审频控。

## 工作流做了什么

1. 从官方分发下载 Linux 版 toy CLI，并用同目录的 `.sha256` 校验（`latest` 滚动时自动重试）。
2. `pnpm install` + `NUXT_APP_BASE_URL=/toy/$TOY_SLUG/ pnpm generate`，同时注入
   `NUXT_PUBLIC_INTERNAL_API_BASE` / `NUXT_PUBLIC_CLOUDERY_API_BASE` / `NUXT_PUBLIC_TOY_MODE=1`。
3. 包体预检（与 toy 的本地预检同口径）：入口 `index.html` ≤ 1 MiB、资源前缀正确、
   `internalApiBase` 是线上地址（不是 localhost）、Toy SDK 已注入、所有 HTML 无站外
   `<a>` / `mailto:`、打印包体大小。
   toy CLI 自己还会再查一次入口体积、图片单边 < 10000px 和账号包体上限。
4. `toy update "$TOY_ID" .output/public --json --yes` 提交审核；`--yes` 表示跳过交互确认。
5. 把 CLI 输出、预览链接写进运行摘要并留 artifact。

Toy 模式包体实测：**338 个文件 / 17.66 MiB**，入口 `index.html` 约 **125 KB**，均在限制内。

## 已知限制（重要）

1. **回源站必须部署带 CORS 的版本。** Toy 的评分请求是跨域到 `pt.cldery.com`；
   没部署时 `OPTIONS /api/submit` 返回 404、实际响应也没有 `Access-Control-Allow-Origin`，
   浏览器会拦下，表现为「提交失败」。用上面的 curl 验过再提审。
2. Toy 登录用 `toy.getUserProfile()`（B站昵称/头像/Toy 内假名），不建立云术身份中心会话，
   所以云同步仍关闭；AI 解读走 ClouderyApi（`api.cloudery.cn`），ClouderyApi 侧已把
   `https://www.bilibili.com`、`https://www.bilibilitoy.com` 并入 CORS/CSRF 白名单
   （代码与线上 `appsettings.json` 都已补）。
3. 首页与各量表页的题库在预渲染时已写进 `_payload.json`，Toy 上首屏不依赖回源；
   只有提交、结果页补量表信息时才打 API。
4. 预览链接在 `/toy/preview/<author>/` 下，而构建产物资源前缀是 `/toy/<slug>/`；
   若平台预览不做路径改写，预览页会缺资源 —— 以提审后的线上页为准。
5. Toy 包体上限、提审策略由平台侧控制，失败信息看 CLI 输出；超过上限时先瘦身
   （当前最大单文件是 8.26 MiB 的 `HarmonyOS_Sans_SC_Regular.ttf`）。

## 回滚

CI 没有「一键回滚」：重新打一个旧提交的 `toy-v*` tag 触发一次更新即可。
本地 `toy history` 只记录发布流水，不保存历史包体；需要保留的包请自行归档 zip。
