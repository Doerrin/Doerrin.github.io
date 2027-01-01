# 参与与维护约定

这份文件面向要修改本仓库的人，也包括 AI 助手。README 只回答「这是什么、怎么看、怎么跑」；具体规则集中放在这里。

## 文档各管什么

| 文件 | 内容 |
|------|------|
| `README.md` | 项目是什么、有什么功能、怎么预览、素材说明、AI 辅助声明 |
| `CHANGELOG.md` | 已经完成并落地的改动，按时间倒序 |
| `ROADMAP.md` | 还没决定做不做、或尚未验收的候选事项 |
| `CONTRIBUTING.md` | 数据维护、提交信息、issue、版本与发布规则 |
| `LICENSE` | 代码使用许可（MIT） |

README 是给人看的，不把任务清单、流水账和操作规则堆进去。AI 辅助声明属于给读者的信息，保留在 README 末尾。

## 仓库边界

- 这是一个单仓库、纯静态的个人网站，功能改动直接留在本仓库，不需要按页面或功能拆仓。
- 网站运行只需要仓库里的静态文件，没有构建步骤；不要把网站再打包一份放进仓库。
- `.venv/`、`__pycache__/`、缓存、凭据和本机临时文件不进 git。
- 小改动可以直接在 `main` 上完成并验证；需要保留较长时间的实验再用短分支，合并后删除。
- 不把互不相关的改动混在同一次提交里；已经推送的历史不回头改写，也不擅自强推。
- 本仓库代码采用 MIT License，见 `LICENSE`；不擅自更换许可证。第三方素材不在 MIT 授权范围内，其版权归原权利人所有。

## 本地验证

改动后先在仓库根目录运行静态服务器并实际打开页面：

```powershell
python -m http.server 8000
```

访问 <http://localhost:8000/>。涉及数据或筛选时，至少检查修改的分类、搜索和详情页是否正常；涉及脚本时，用 `python tools/<脚本名>.py` 确认可以运行。

数据修改后运行：

```powershell
python tools/validate_data.py
```

它会检查作品、项目和活动的字段、ID、评分、标签、全成就类型与引用；本地封面会检查文件是否存在与比例，活动 ID 也会与仓库 ID 比对。出现 `errors` 时先修复再提交。

提交前用 `git status` 和 `git diff` 核对改动，确保没有把 `.venv/`、缓存或无关修改带进去。

## 前端结构

- `css/tokens.css`：颜色、圆角、阴影、间距、密度和明暗主题的变量；
- `css/base.css`、`layout.css`、`components.css`、`pages.css`：基础样式、页面骨架、组件和页面；
- `js/config.js`：作品分类与项目配置，当前开放 `games`、`movies` 与 `tv`；
- `js/data.js`：加载可见分类与项目快照，建立按分类、ID 查找的索引；
- `js/router.js`：hash 路由与浏览器前进后退；
- `js/pages/`：首页、分类、搜索、项目、关于页面；
- `js/components/`：统一作品卡片、项目卡片、详情/项目弹层、封面过渡动画和设置面板；
- `index.html` 内的 SVG 图标库：界面操作图标统一使用这里的线条图标。

新增作品分类时，先在配置表注册分类、数据文件和图标，再增加对应页面模块；项目展示、未来的旅游足迹地图这类结构不同的内容使用独立页面模块，不强行套用作品卡片的数据结构。

## 内容数据

作品内容保存在 `data/games.json`、`data/movies.json` 和 `data/tv.json`，每个文件都是 JSON 数组。

| 字段 | 说明 |
|------|------|
| `id` | 数字，在同一个 `category` 内唯一；不同分类之间可以重复 |
| `title` | 作品名 |
| `category` | `games` / `movies` / `tv`，与文件名一致 |
| `score` | 0–10 的数字评分 |
| `tags` | 字符串数组；可包含类型、系列和内容形式标签（如 `侏罗纪`、`超级英雄`、`真人剧`、`动画`），用于筛选 |
| `review` | 短评，可为空字符串 |
| `achievement` | 布尔值，仅 `games` 使用；`true` 时卡片右上角显示奖杯 |
| `cover` | 本地相对路径或 HTTPS 远程地址，推荐 2:3 竖版；没有时为空字符串 |
| `steamAppId` | Steam App ID，仅 `games` 使用；用于加载 Steam 竖版库封面 |
| `tmdbId` | TMDB 电影/剧集 ID，电影或剧集可选；用于标记来源与同步封面 |

游戏封面按 `steamAppId` 请求 Steam 的 `library_600x900.jpg`，失败时回退到本地 `cover`，再失败显示统一占位图。封面始终完整显示，不裁切；本地封面比例不是 2:3 时会留白并产生校验警告。第三方图片不要标成自己的原创或开源素材。

剧集使用独立的 `data/tv.json` 和 `#/tv` 页面，与电影分开浏览；卡片和详情沿用同一套组件。剧集标签用 `真人剧` 或 `动画` 区分内容形式，其余标签记录类型、主题或系列。

电影和剧集海报可以使用 TMDB 图片 CDN 的 HTTPS 地址，不必把图片存进仓库。为作品填写 `tmdbId` 后，可运行脚本刷新封面；默认只预览，确认后再写入：

```powershell
python tools/sync_tmdb.py --key-file <仓库外的密钥文件>
python tools/sync_tmdb.py --key-file <仓库外的密钥文件> --apply
```

密钥文件可包含 TMDB v3 API Key 或 v4 只读访问令牌，只放在仓库外，也可通过环境变量 `TMDB_API_KEY` 或 `TMDB_READ_ACCESS_TOKEN` 提供。脚本默认同时处理 `movies.json` 和 `tv.json`，可用 `--category movies` 或 `--category tv` 只更新一类。脚本默认保留手写 `tags`；加 `--update-tags` 才会改用 TMDB 类型覆盖，会同时丢掉系列标签。默认 API 地址为 `api.tmdb.org`，可用 `TMDB_API_BASE` 覆盖；图片默认使用同一 TMDB 图片 CDN 的 `images.tmdb.org` 域名，可用 `TMDB_IMAGE_BASE` 覆盖。同步后运行校验脚本。

使用 TMDB 数据或图片时，要保留“关于”页的 TMDB 官方 logo 与 API 声明；不要修改 logo 或移除署名。官方图片域名是 `image.tmdb.org`，当前使用的 `images.tmdb.org` 指向同一图片 CDN，在部分网络中更稳定。

## 项目数据

`data/projects.json` 是 `Doerrin` 的 GitHub 公开仓库快照，卡片和详情直接读取这份数据，不依赖运行时调用 GitHub API。字段包括：

`id`、`name`、`fullName`、`description`、`url`、`homepage`、`language`、`topics`、`stars`、`forks`、`fork`、`archived`、`createdAt`、`updatedAt`、`pushedAt`、`defaultBranch`、`license`。

需要更新仓库列表时运行：

```powershell
python tools/sync_projects.py
```

脚本只读取公开仓库（`GET /users/Doerrin/repos?type=owner`），按最近推送时间倒序写入，不会修改活动数据。若触发匿名 API 频率限制，可临时使用环境变量 `GITHUB_TOKEN`，不要把 token 写进仓库。同步后运行 `python tools/validate_data.py` 检查数据。

### 参与活动

非 GitHub 仓库的参与经历保存在 `data/activities.json`，在项目页单独显示为“参与活动”，与“GitHub 仓库”分组区分。活动卡片和详情不显示 Stars、Forks 等仓库指标，只保留活动类型、参与身份、主题标签和活动页面链接。

| 字段 | 说明 |
|------|------|
| `id` | 正整数，需与 `projects.json` 中的仓库 ID 不重复 |
| `kind` | 固定为 `event` |
| `name` | 活动名称 |
| `description` | 活动说明，可为空字符串 |
| `url` | 活动页面地址，必须是 HTTPS |
| `eventType` | 活动形式，如 `线上漫展` |
| `role` | 参与身份，如 `参与` |
| `topics` | 主题标签字符串数组 |

## 提交信息

格式：

```text
类型: 描述
```

冒号用英文冒号，后面跟一个空格。类型使用：

| 类型 | 用途 |
|------|------|
| `Feat` | 新功能 |
| `Fix` | 修复问题 |
| `Docs` | 文档 |
| `Refactor` | 重构，不改变外部行为 |
| `Style` | 格式、样式，不影响逻辑 |
| `Perf` | 性能优化 |
| `Test` | 测试 |
| `Chore` | 杂项：依赖、配置、`.gitignore` |

首行要能单独读懂，主要改什么就用哪个类型。一次提交确实包含多类紧密相关的改动时，可以在正文里分条写明；互不相关的改动仍然拆开提交。

示例：

```text
Docs: 整理仓库文档与忽略规则
Feat: 支持按短评搜索
Fix: 修复点击已选标签无法取消筛选的问题
```

仓库里已有的旧提交不追溯改写，新约定从后续提交开始执行。

## AI 辅助声明

每个仓库的 README 末尾保留一张表，按四个方面说明 AI 参与程度：

| 方面 | 包含内容 |
|------|----------|
| 文档 | README、注释、更新日志等 |
| 管理 | 目录结构、忽略规则、提交整理、版本与发布 |
| 代码 | 业务逻辑、样式、脚本 |
| 美术 | 头像、封面、图标等视觉素材 |

程度分四档：

| 程度 | 含义 |
|------|------|
| 全部 | 该方面全部由 AI 生成 |
| 部分 | AI 参与，本人有修改、补充或确认 |
| 人工 | 全部由本人完成 |
| 开源 | 来自第三方开源资源，必须写清来源与许可证 |

「公开可访问」不等于「开源」。来自第三方但并非开源的素材，不要标成「开源」，应写明「第三方素材（非开源）」、来源和权利状态。AI 修改了某个方面后，要同步更新 README 的声明，不能让它长期过期。

## 任务与 issue

- 还没想清楚、或没有验收标准的想法先放在 `ROADMAP.md`，不要为了记账就开 issue。
- 只有具体到「做完后怎么验证」、并且决定开始时，才转成 issue；issue 的标题写要做什么，正文写验收标准。
- 本仓库是个人仓库。除非作者明确要求，不批量新建、重开或关闭 issue。
- 已经决定不做的 issue 可用 `Close as not planned` 留下记录，而不是直接删除。

## 版本与发布

- 本站由 GitHub Pages 托管仓库里的静态文件；推送到 `main` 后由 `.github/workflows/pages.yml` 自动发布，日常更新不需要单独打 tag 或发 Release。
- 如果以后需要给站点留固定快照，版本号仍用 `A.B.C`：A 为框架性或整体结构改动，B 为 bug 修复，C 为对逻辑没有影响的文档或文字改动；只在发布快照时进位。
- 多项目共仓时 tag 要带项目前缀，本站可使用 `site-vA.B.C`，不要用裸 `v1.0.0`。
- 将来若有导出包、压缩包等分发产物，放 GitHub Releases，不提交进源码仓库。
