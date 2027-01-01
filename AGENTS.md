# 兴趣卡项目协作协议（切片模式）

本文件是本工程的本地协作约定，优先级高于当前工程内的上游 skill。上游 skill 由 CLI 随 `pull` 安装到当前工程（本机目前为 `<工程目录>/.cursor/skills/`，以 `pull --json` 返回的 `data.skills[].path` 为准），保留为参考资料库，不整体重写、不手动修改（CLI 会随升级刷新）；CLI 入口 skill 保留在全局 `~/.agents/skills/douyin-interest-card-cli/`。

> 本文件只维护在父目录 `interest-card/`，不复制到各子工程；如确需同步到沙箱，可临时复制并在工程 `.gitignore` 忽略 `AGENTS.md`。

## 一、工作模式

1. **一次只做一个切片**：每轮只完成用户指定的切片（或本文件列出的一个切片），做完即停，等用户确认后再进入下一片。
2. **禁止自动推进**：不得擅自进入下一阶段，不得顺手做设计、优化、发布、封面、基础信息等未点名的工作。
3. **按需分级读取上游 skill**（不整体通读）：
   - 大 reference 与脚本：禁止整份读，先 Grep 标题/目录，再局部 Read 当前切片需要的小节；
   - `SKILL.md`：先看标题，再局部读流程、约束、验收相关小节；确有必要时可通读，但避免每次全读；
   - 设计/生成类：按「参考文档索引」优先读切片指定小节，必要时用 `check-design.py` 等校验脚本补检。
4. **切片开始前**先回复：要改哪些文件、预计改什么、本轮不做什么；用户确认或已在指令中明确范围后动手。
5. **切片结束**回复固定四项：改了哪些文件、跑了哪些校验、还遗留什么、下一片建议。界面效果不默认截图或读图，由用户在网页端查看；仅在用户明确要求时调用浏览器截图。
6. **不扩大范围**：遇到切片之外的 bug 或需求，只记录在回复里，不顺手修。
7. 用户当前轮指令优先级最高；与上游 skill 冲突时以用户指令和本文件为准。

## 二、切片清单

| 切片 | 目标 | 主要产物 | 默认停止点 |
| --- | --- | --- | --- |
| S0 勘察 | 只读看懂工程现状，不改代码 | 一页勘察结论 + 校准后的切片任务清单 | 等确认切片顺序 |
| S1 设计 | 确定视觉方向与素材清单 | `DESIGN.md`（或用户指定的设计稿）+ 素材清单 | 等确认设计再进入实现 |
| S2 卡面骨架 | 卡面静态结构、布局、文案 | `opencard/src/` 静态页面 | `push` + `verify`（用户网页查看） |
| S3 核心玩法 | 每轮只落一个机制（如出题/判定/计分/计时） | 对应逻辑与状态 | `push` + `verify`（用户网页查看） |
| S4 反馈与结果 | 对错反馈、结果展示、动效、重开 | 交互反馈与结果态 | 同上 |
| S5 落地页 | 落地页内容与卡面结果承接 | `src/`（必要时 `server/`） | `push` + `verify`（用户网页查看） |
| S6 收尾 | 发布资料、图标与封面、发布预检（precheck / publish check） | 完整发布资料与素材 + 预检凭证 | 停在可发布状态，等用户明确命令后再执行 `publish submit` 正式发布 |

补充规则：

- S3 / S4 可按玩法继续拆小，一轮只做一个可独立验收的点。
- 不默认调用浏览器截图或读图；界面完成后 `push` + `verify`，由用户在网页端查看效果和反馈，仅在用户明确要求时截图（S6 封面所需的真实卡面截图除外）。
- `preview` 二维码由用户自行刷新；不默认生成或更新预览二维码，仅在用户明确要求时执行。
- 设计评审、子 Agent 审美评分、`optimize`、`game-perf`、`llm` 等，只在对应切片或用户明确要求时做，不默认执行。
- S6 默认只做发布前准备：名称/简介/搜索词等资料、发布必需图标、1080×1920 封面、`precheck` 与 `publish check`；用户说做 S6 即视为授权执行这些发布前动作。功能验收交给前面的切片，S6 不重复做性能复核、`verify --full` 或真机预览；仅当 S6 期间改过代码/素材或用户明确要求时再补跑。**只有正式 `publish submit` 必须等用户明确命令后才执行。**
- **封面硬规则（S6）**：封面必须基于真实卡面截图制作：先在真实预览中截取一张卡面（如待机态），以截图为唯一 UI 来源，裁切 3:4 核心画面后扩画为 1080×1920；上下仅延展纯色/氛围背景，不用模型重画卡面 UI，不编造标题、副标题或假按钮。审图时必须核对封面页面与真实卡面一致；S6 为封面截取真实卡面图属于发布必需动作。
- 封面与图标属于发布必需素材；S6 中可生成并保存，但不得生成与发布无关的插画或装饰图。

## 三、本地命令与版本

当前本地 CLI 通过 pnpm devDependency 安装在父目录，不使用全局安装。所有 CLI 命令统一在父目录 `interest-card/` 下用 `pnpm exec interest-card-cli`（或 `pnpm ic`）运行；工程级命令在子命令后加 `--dir ./<工程目录>`（替换为实际目标工程），账号级命令（登录、`list`、`pull`）不需要 `--dir`：

```bash
pnpm exec interest-card-cli status --dir ./<工程目录> --json
pnpm exec interest-card-cli push --dir ./<工程目录> --message "<16字以内改动摘要>" --json
pnpm exec interest-card-cli verify --dir ./<工程目录> --json
pnpm exec interest-card-cli verify --dir ./<工程目录> --full --json
pnpm exec interest-card-cli browser open --dir ./<工程目录> --shot card
pnpm exec interest-card-cli browser snap --dir ./<工程目录> --area face --name face
pnpm exec interest-card-cli preview --dir ./<工程目录> --json
pnpm exec interest-card-cli transfer-file --dir ./<工程目录> .tmp/xxx.png --json
pnpm exec interest-card-cli asset card-background --dir ./<工程目录> .tmp/bg.jpg --json
pnpm exec interest-card-cli deps add --dir ./<工程目录> <包名> --json
pnpm exec interest-card-cli publish config --dir ./<工程目录> --json
pnpm exec interest-card-cli precheck --dir ./<工程目录> --json
pnpm exec interest-card-cli publish submit --dir ./<工程目录> --json
```

- 登录、拉取、发布等交互命令先读 `~/.agents/skills/douyin-interest-card-cli/SKILL.md` 的对应小节再执行；授权链接、确认链接必须原样转给用户，不代点。
- 会话开始时如执行版本检查用 `pnpm exec interest-card-cli upgrade --check --json`；提示需要升级时停下来告诉用户，由用户决定用 pnpm 更新 devDependency，**不要执行全局安装**。
- 卡片工程的依赖、构建、校验都在沙箱执行：**不要**在子工程内执行其 `package.json` 里的 `build` / `dev` / `verify` 等脚本或安装依赖，也不要手改 `package.json` 或锁文件来加依赖；CLI 命令本身统一在父目录用 `pnpm exec interest-card-cli`（或 `pnpm ic`）运行。

## 四、红线摘要

以下约束来自上游 skill，仍然生效：

- **受保护脚本不可动**：模板自带的 `scripts/`、`server/scripts/` 下所有脚本均视为受保护（如 `scripts/pack.sh`、`scripts/dev_run.sh`、`scripts/lint.sh`、`scripts/check-routes.js`、`scripts/validate-feed-card.js`、`server/scripts/init-mysql-db.js`、`server/scripts/start-server.js` 等，具体清单以工程内实际文件为准），不得新增、修改、删除，也不得绕过校验。
- **目录边界**：卡面 UI 只写 `opencard/src/`；落地页写 `src/` 和 `server/`；不要用 `src/` 写卡面，不要在卡面重复宿主标题和底部按钮。
- **框架固定**：落地页为 Taro + React，兴趣卡为 Taro DSL（React + TS，`renderType: 'lynx'`）。不写 H5/DOM 兼容分支，不用 `web-view` / `iframe`，不自定义导航栏 API。
- **OpenCard 交互约束**：只用 Taro 白名单组件与 API；禁用 move 类手势（`onTouchMove`、`onPointerMove`、drag/pan/swipe 等）；`onClick` 等离散事件可正常用。
- **资源必须平台托管**：图片/音频/视频/字体/GLB 先在 `.tmp/` 准备（单文件 ≤ 10MiB，格式白名单），再 `transfer-file` 转存；禁止写外站 URL、时效签名 URL、本地路径、`data:`、示例地址；不把大资源打进 `src/`。
- **接口限制**：只调本工程 `server/` 接口和平台 SDK；不直接请求外站（天气/翻译/行情等也不行），需要外部数据就本地固化或写进项目数据库。
- **背景音乐**：普通兴趣卡只配 `feed/feed-card.json` 的 `BgMusicUrl` 和 `BgmConfig`，由宿主播放；不在卡面/落地页自建播放器，不改 `meta.bgm`。音频需纯器乐、无口播/引导、无明显杂音。
- **背景音乐不自动生成、不自动定曲**：需要或更换 BGM 时，先列出 `bgm-catalog.json` 候选曲目供用户选择，或请用户提供本地音频；用户明确选定前不写入、不调用音乐生成工具，除非用户明确要求生成。
- **内容与体验审核**：不做禁入领域/禁入服务（金融引导、医疗、K12、交友社区、导流留资、购物下单等）；玩法结果必须来自真实操作，禁止虚假交互、写死结果、承诺不兑现。
- **标题与资料**：卡片顶部标题来自 `feed/feed-card.json` 的 `RecommendReasonPrefix` + `RecommendReasonSuffix`（4~10 字），`PlanName` 一并改；首次交付前核对 `publish config` 的名称、简介、图标、搜索词、封面。
- **素材合规**：无水印、不变形、清晰、文字对比度够、有圆角容器和纯色延展遮罩、内容不超出边框。
- **图片生成默认关闭**：卡面和落地页默认用 CSS / 极简撞色 / 纯排版实现，不主动调用 ImageGen 生成插画或装饰图。发布必需的图标、封面，或确有必要用图片的场景，先说明理由并取得用户确认后再生成；用户明确要求生成的除外。

## 五、参考文档索引（按需局部读取）

上游 skill 在当前工程的 `.cursor/skills/` 下（每次 `pull` 后以返回的 `data.skills[].path` 为准），不整份读，只查对应部分；工程内 skill 路径相对当前工程根目录，CLI 入口 skill 在全局 `~/.agents/skills/`：

| 场景 | 查阅位置 |
| --- | --- |
| 本地 CLI 流程、push/verify/截图/发布 | `~/.agents/skills/douyin-interest-card-cli/SKILL.md`（按标题 Grep 后局部读） |
| 素材上传、背景音乐、基础信息 | `~/.agents/skills/douyin-interest-card-cli/SKILL.md` + `references/basic-info.md`、`references/card-background.md`、`references/transparent-assets.md`、`references/media-fallback.md`（均在该 skill 目录下） |
| 发布/审核/撤回/运营数据 | `~/.agents/skills/douyin-interest-card-cli/references/publish.md` |
| 落地页结构、Taro 页面、Tailwind、隐私/基础信息 | `.cursor/skills/douyin-interest-card-generate/references/microapp/microapp.md`（只读相关小节） |
| 卡面结构、OpenCard 规范 | `.cursor/skills/douyin-interest-card-generate/references/opencard/opencard.md` |
| 卡面 TSX/DSL 写法 | `.cursor/skills/douyin-interest-card-generate/references/opencard/taro-dsl.md` |
| 卡面组件白名单 / Canvas | `.cursor/skills/douyin-interest-card-generate/references/opencard/components.md` |
| 卡面 CSS（Lynx 能力表） | `.cursor/skills/douyin-interest-card-generate/references/opencard/rendering.md` |
| 卡面运行时 API / `useCardTaro` | `.cursor/skills/douyin-interest-card-capability/references/opencard/runtime.md` |
| 审核规则 | `.cursor/skills/douyin-interest-card-generate/references/microapp/audit-compliance.md` |
| 首屏/性能 | `.cursor/skills/douyin-interest-card-generate/references/common/first-screen.md`、`douyin-interest-card-optimize/SKILL.md` |
| Canvas 2D / 3D | `.cursor/skills/douyin-interest-card-generate/references/common/canvas-2d.md`、`canvas-3d.md` |
| 视觉方向与素材流程 | `.cursor/skills/douyin-interest-card-design/SKILL.md` + `references/visual-assets.md` |
| 复刻游戏 / 游戏性能 | `.cursor/skills/douyin-interest-card-game-remix/SKILL.md`、`douyin-interest-card-game-perf/SKILL.md` |
| AI 能力接入 | `.cursor/skills/douyin-interest-card-llm/SKILL.md` |
| 前端组件 API 检索 | `.cursor/skills/douyin-interest-card-capability/`（用 Grep 找具体 API，不读整目录） |

## 六、父目录与多工程约定

- 父目录 `interest-card/` 是本地 CLI 外壳（`package.json`、`pnpm-lock.yaml`、`node_modules`、`.npmrc`、本文件），同时充当多工程控制台，本身不对应任何具体卡片工程。
- 每个卡片工程是父目录下的独立子目录（如 `sezhun-tiaozhan/`），各自拉取后才有 `opencard/`、`src/`、`server/`、`feed/`、`config/`、`scripts/`、`.dycard/project.json`；多个工程可并存，具体列表用 `list` 或目录查看，不在本文件维护项目清单。
- 每轮开始先确认本轮目标工程目录；工程命令统一在子命令后带 `--dir ./<工程目录>`（如 `pnpm exec interest-card-cli status --dir ./sezhun-tiaozhan --json`），不要跨工程混用；父目录外壳本身没有 `.dycard/project.json`，省略 `--dir` 会报 `CARD_NOT_LINKED`。登录、`list`、`pull` 等账号级命令不需要 `--dir`。
- **搜索限制**：所有搜索/读文件必须限定到本轮具体子工程路径（如 `sezhun-tiaozhan/opencard/src`，仅为示例）；禁止在父目录全量 `glob` / `grep` / `find`，避免扫到其他工程、`node_modules`、技能目录等目录。
- **会话隔离**：每个工程或切片尽量新开会话，避免同一长对话累积多个工程的上下文。
- 新拉取的工程先做 S0 勘察（只读），进入切片前先和用户确认本轮目标。

## 七、通用段位词表（跨工程复用）

段位命名统一采用「段位前缀 · 幽默副称号」格式（参考秒感：`传说 · 人形原子钟`、`入门 · 差不多先生`），前缀参考 LoL 段位从低到高补全为 10 档：

| 档 | 段位前缀 | 说明 |
| --- | --- | --- |
| 1 | 黑铁 | 最低档，刚上手 |
| 2 | 青铜 | 开始了解 |
| 3 | 白银 | 掌握基础 |
| 4 | 黄金 | 稳定发挥 |
| 5 | 铂金 | 高于平均 |
| 6 | 钻石 | 接近顶级 |
| 7 | 大师 | 顶级水平 |
| 8 | 宗师 | 极少数高手 |
| 9 | 传说 | 稀有高阶 |
| 10 | 王者 | 最高档，极少数 |

- 工程档位数可按需取上表子集（如只用 4 档时取 黑铁 / 黄金 / 大师 / 王者），保持从低到高顺序，可跳档，顺序不得颠倒，也不新造同级前缀。
- 存量工程已使用的旧前缀（入门 / 进阶 / 熟练 / 高手 / 大师 / 传说）继续兼容，按原顺序 入门 < 进阶 < 熟练 < 高手 < 大师 < 传说 使用，不强制迁移；新工程统一使用上表。
- 每个工程的具体阈值与副称号写在各工程 `DESIGN.md`，本表只维护通用前缀；新增前缀先在本表登记再使用。
- 隐藏彩蛋档可在最高档之上另设，不与本表冲突（如秒感的「隐藏彩蛋 · 零误差 / 硬核零误差」）。
