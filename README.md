# 知识库（InkVault）

[中文](README.md) | [English](README.en.md)

![InkVault preview](preview.png)

![license](https://img.shields.io/github/license/helidan136/ink-vault) ![release](https://img.shields.io/github/v/release/helidan136/ink-vault) ![DeepSeek Harness](https://img.shields.io/badge/DeepSeek%20Harness-plugin-7bd9ff)

> **InkVault** 是一个常驻 DeepSeek Harness 左侧栏的本地 Markdown 知识库插件：固定总仓库下管理多个子仓库，支持跨子仓库双向链接、可旋转缩放的三维「总宇宙」星团图谱、JSON Canvas 白板、全库搜索、双链自动补全和增强 Markdown 预览。所有内容都是本机普通文件，不上传、不联网。

## 功能亮点

- **多子仓库 + 跨仓库双向链接**：`[[笔记名]]`、`[[子仓库名:笔记路径]]`、别名与 `#标题`；预览点击、反向链接与图谱全部联动。
- **三维总宇宙星团图谱**：每个子仓库是一个独立配色的星团，支持拖拽旋转、右键/Shift 平移、滚轮与按钮缩放、星团聚焦、点击星点打开笔记。
- **增强 Markdown 预览**：GFM 表格、任务列表、常见语言代码高亮、标题锚点与跨笔记标题跳转。
- **全库搜索与双链补全**：输入 `[[` 自动提示当前/跨子仓库笔记；放大镜搜索全库标题、路径和正文，结果可打开笔记或在总宇宙定位星点。
- **JSON Canvas 白板**：文本、笔记、图片、链接卡片与连线，自动保存为开放格式的 `.canvas` 文件。
- **本地实时协作**：递归监听文件系统并通过 SSE 刷新界面，外部编辑器改动会自动同步或提示重载。

把本地 Markdown 知识库直接常驻在 DSH 官方左侧栏。插件采用**固定总仓库 + 子仓库**结构：

- **总仓库**：`D:\deepseek\知识库`，路径写死在 Host 端，界面中不可修改、重命名、切换或删除。插件不会在总仓库根目录显示或编辑文件。
- **子仓库**：总仓库的直接下一级文件夹。每个子仓库是一个可编辑的本地 Markdown 仓库，拥有自己的文件树、`[[双向链接]]` 图谱、JSON Canvas 白板和 `.trash`。
- 子仓库**只能在总仓库内新增或删除**；所有文件操作 API 都会校验目标必须是总仓库的直接下级子仓库。

所有内容都是普通本地文件：笔记是 `.md`，白板是 `.canvas`（JSON Canvas 开放格式），图片保持原样。可以用 Git 版本管理，也可以用其他编辑器直接修改。

> 官方左栏的内容区域是单占位槽，所以知识库常驻时会替代 DSH 的工作区/会话列表。左栏底部提供「会话」按钮可切回官方会话列表；切回后按钮变为「显示知识库」，再点即可回到知识库。也可以点击全局导航的「知识库」图标打开主面板，此时若左栏处于会话视图会自动切回知识库。

## 安装

- 本机包目录：`ink-vault`（包名 `@local/ink-vault`，版本 0.1.0）。
- 在 DSH 的「插件」管理中「添加插件 / 添加本地目录」，选择包含 `package.json` 的 `ink-vault` 目录即可。
- 已在当前 DSH 0.4.0-rc.1 desktop profile 中安装并启用。
- 安装后会常驻官方左侧栏，并在全局导航里出现「知识库」图标入口（带原创图标）。

## 使用方式

1. 如果官方左栏显示的是会话列表，点击左栏底部的「显示知识库」，或点击全局导航里的「知识库」图标。
2. 官方左栏顶部固定显示「总仓库 · 知识库」。下面的「子仓库」区列出总仓库里的所有直接子文件夹。
   - 没有任何子仓库时，左栏会提示「还没有子仓库」；主面板欢迎页也会显示固定总仓库路径和「新建子仓库」按钮。
   - 点击某个子仓库行即可选中并打开它；左栏随后出现「文件 / 图谱」页签，主面板打开该子仓库的编辑器区域。
3. 选中子仓库后，左栏「文件」页签显示它的文件夹树，支持新建笔记（名称可包含子文件夹，如 `读书/摘要`）与新建白板；点 `.md` 在主面板打开编辑器，点 `.canvas` 打开白板，点图片预览。
   - 文件行悬停（或键盘聚焦）时右侧出现 **重命名**、**删除** 按钮。重命名只修改当前子仓库内的文件名，必须保留原扩展名（界面会自动补全扩展名，不能输入路径分隔符）。
   - 删除文件会先确认，然后移到该子仓库的 `.trash` 文件夹（带时间戳），不会直接抹掉数据，可以手动从磁盘恢复。
   - 每个子仓库有一个共享索引，默认是根目录的 `索引.md`；当前索引名记录在子仓库的 `.ink-vault/index.json` 中。通过插件新建的笔记会自动在正文末尾链接到当前索引；打开子仓库时会自动创建缺失索引，给没有任何入链/出链的孤立笔记补上索引链接，并修复旧版 `[[索引]]` 断链（已有链接的笔记不改动；保留原文，仅在末尾追加或改写索引链接）。**索引可以在文件树里重命名**：插件会同步改写所有笔记中指向它的 `[[旧名]]`（保留别名 `|…` 和标题 `#…`），更新索引名记录，之后新建和自动补链都使用新名字。索引笔记原有内容不会被覆盖。
4. 左栏「图谱」页签与右侧放大的图谱显示同一个「总宇宙」：把总仓库里所有子仓库放进同一张三维星图。
   - **每个子仓库是一个星团**：同一子仓库的笔记聚在同一片星域，使用同一星团主色；星团上方显示子仓库名与笔记数量，背景有对应颜色的星云光晕。空子仓库也会显示名称和 0 篇笔记。笔记和链接越多，星团越亮、光雾越浓。默认 7 种星团配色，超过 7 个子仓库时自动为新增星团生成新色，不会撞色。星团内星点间距会随星团笔记数缓慢增大，并设置了更宽松的上限半径；新增或删除笔记时该星团会按新间距重新排布，之后添加的星点也会沿用这套间距。图谱固定使用深色宇宙配色，与界面明暗主题无关。
   - 每个笔记是一个星点，`[[笔记名]]`、`[[笔记名|别名]]`、`[[笔记名#标题]]` 都算链接；仓库内链接是星团内部的实线弧光，跨子仓库链接是连接两个星团的虚线弧光。节点大小随链接数量增加，条目较多的星团节点标签在悬停或聚焦时显示；目标笔记尚不存在时显示虚线「缺失」节点。
   - **交互**：整个宇宙会自动缓慢旋转；按住空白处拖动可自由旋转（左右改变水平角、上下改变俯仰角），松开后继续自动旋转；右键拖动或按住 Shift 拖动可平移视角；**在总宇宙中星点不能再单独拖走**——按住星点拖动同样是旋转整个视角，星点只负责点击打开。大图谱右上角提供 `−` / 百分比 / `+` 缩放与 `⟳` 重置视角，滚轮以鼠标位置为中心缩放整个宇宙；缩放范围 50%–320%，放大后可用平移找回视野外的星团。点击星团名称可聚焦该星团（其它星团变暗），再次点击或重置视角取消聚焦。
   - **点击左栏小图谱的星点，会在右侧主面板放大打开总宇宙并高亮所点节点，不会直接跳转到笔记。**左栏「图谱」页签右侧的放大按钮也可打开大图谱；此时若有当前笔记，则高亮当前笔记所在星点。
   - 在右侧大图谱中点击星点会打开对应笔记（属于其它子仓库时自动切换并打开）；顶部会显示「总宇宙 · N 星团」与当前焦点节点（带子仓库前缀），「返回笔记」回到之前的笔记；没有打开过笔记时按钮为「返回」，回到空白状态。大图谱打开时，再点左栏小图谱中的其它星点即可切换焦点。
   - 星点可用 Tab 聚焦后按 Enter 或空格操作：小图谱中聚焦并放大总宇宙，大图谱中打开对应笔记；星团名称也可用 Tab 聚焦后按 Enter 或空格聚焦/取消聚焦。节点很多时，非焦点标签默认收细，悬停或聚焦时显示。
5. 笔记页顶部可在「编辑 / 预览」之间切换，并提供手动「保存」。编辑时 900 ms 防抖自动保存；切换笔记或关闭面板时会尝试落盘。编辑器输入 `[[` 时会弹出插入双链面板：默认列出当前子仓库和其它子仓库的笔记，继续输入可筛选（当前子仓库插入 `[[路径/笔记名]]`，其它子仓库插入 `[[子仓库:路径/笔记名]]`）；用 `↑` / `↓` 选择，`Enter` 或 `Tab` 插入，`Esc` 关闭，鼠标悬停/点击同样可用。
6. 预览支持 GFM 管道表格（含对齐、单元格内双链/行内格式、横向滚动）、任务列表（`- [ ]` / `- [x]`）、常见语言代码块轻量高亮（js/ts、python、shell/PowerShell、JSON、SQL、C/C++/Java/C#/Go/Rust、HTML 等）以及标题锚点：`[[#标题]]` 或 `[文字](#标题)` 会在当前预览平滑滚动到对应标题。点击带下划线的 `[[链接]]` 可跳转；预览底部「被引用」列出反向链接。
7. 白板（`.canvas`）：
   - 工具栏可添加 **文本卡片**、**笔记卡片**、**图片卡片**（来自子仓库里的图片文件）、**链接卡片**。
   - 拖动卡片标题移动卡片；拖拽空白处平移视图；滚轮缩放；`−` / `%` / `+` / 「重置视图」控制缩放。
   - 打开「连线」后，先点击起点卡片标题（高亮），再点击终点卡片，即可创建一条边；再次点击同一张卡片可取消选择。「删除」会删除选中的节点（连同其边）或选中的边，并显示一条可撤销提示。
   - 点击笔记卡片标题栏的「打开」可直接进入该笔记。
   - 白板改动 700 ms 防抖自动保存为 JSON Canvas（节点支持 `text` / `file` / `link`；文件节点以 `file` 指向当前子仓库内的相对路径）。
8. **实时监听**：
   - 选中子仓库后，Host 端用递归 `fs.watch` 监听该子仓库（不可用时回退为轮询），通过 SSE 推送文件变更。外部新增、修改、删除文件会自动刷新左栏文件树与图谱；未修改的已打开笔记/白板会自动重载，有未保存草稿时会显示「该文件已在磁盘上被外部修改」提示，由你决定是否重新加载。左栏标题旁的绿点与「实时」表示子仓库监听已连接。
   - 另有总仓库级的递归监听，实时更新「子仓库」列表：外部在总仓库里新建或删除子仓库文件夹后，侧栏列表会自动刷新；其他子仓库里的笔记发生变化时，总宇宙图谱与当前笔记的反向链接也会刷新。
9. 左栏顶部的刷新按钮会同时重读子仓库列表、当前子仓库的文件树、总宇宙图谱与反向链接。

## 跨子仓库链接

- 语法：`[[子仓库名:笔记路径]]`，例如 `[[逆向工程:索引]]`、`[[读书笔记:专题/摘要|别名]]`、`[[读书笔记:索引#标题]]`。冒号使用英文半角 `:`；子仓库名与左栏显示的名称一致（不区分大小写），笔记路径是目标子仓库内的相对路径，可省略 `.md` 后缀。子仓库内部链接仍使用原有的 `[[笔记名]]`。
- 预览：点击跨仓库链接会先保存当前笔记草稿，再切换到目标子仓库并打开对应笔记；如果草稿保存失败会停留在当前笔记并提示，不会带着未保存内容切换。目标子仓库或笔记不存在时会给出提示。编辑页上方会常驻一行 `跨子仓库链接：[[子仓库名:笔记路径]]` 提示，预览中的跨仓库链接使用实线下划线以便区分。
- 图谱：总宇宙里所有子仓库笔记都在各自的星团中；跨子仓库链接以星团之间的虚线弧光显示，点击星点即可打开对应子仓库的笔记（左栏小图谱点击星点仍只放大图谱并聚焦）。反向链接仍会列出其它子仓库中指向当前笔记的来源。
- 反向链接：预览底部的「被引用」会列出其他子仓库中指向当前笔记的来源，并在后面显示来源子仓库徽标；点击即可切换过去。
- 实时刷新：其他子仓库中新增、修改或删除笔记时，总宇宙图谱与反向链接会自动刷新；新建或删除子仓库会更新星团列表以及跨仓库链接的解析/缺失状态。
- 索引改名：重命名某个子仓库的共享索引时，本子仓库内的 `[[旧索引名]]` 以及其他子仓库中显式的 `[[该子仓库:旧索引名]]` 会一起改写（保留别名、标题和 `.md` 后缀）；其他子仓库自己的同名索引链接不受影响。个别链接改写失败时会在提示中列出，便于手动修复。重命名普通笔记仍不会自动改写任何链接。
- 子仓库名称不能包含 `[ ] | #`（以及原有的路径分隔符、Windows 非法字符等），以免无法写入双链语法。

## 全库搜索

左栏顶部（刷新按钮左侧）的放大镜按钮会打开「搜索知识库」弹窗。搜索覆盖所有子仓库的 Markdown 笔记标题、路径、子仓库名和正文，多个关键词用空格分隔时要求全部命中；结果按标题/路径命中优先并提升当前子仓库，显示标题、所属子仓库、路径和命中片段（最多显示前 80 条）。

- 点击结果：切到对应子仓库并打开该笔记（先保存当前草稿；目标笔记不存在时给出提示）。
- 结果右侧的图谱按钮：重置镜头到 100%，直接在总宇宙中定位、高亮该笔记的星点，并自动聚焦它所在的星团（其它星团变暗）。
- `↑` / `↓` 选择，`Enter` 打开第一条/当前选中项，`Esc` 或点击遮罩关闭。

## 让所有会话的 Agent 知道知识库

插件 Host 端通过 DSH 的 `ctx.systemPrompt.section` 向每个会话注入一段简短的知识库使用说明（section 名 `ink-vault:knowledge-base`）。说明里包含固定总仓库路径、子仓库规则，并明确要求 Agent 在用户说「总结/收录/归档/保存到知识库」时：

- 直接使用文件工具，不要读取 DSH 插件源码、安装目录或会话日志；
- 只列出总仓库的直接子文件夹来确认子仓库；多个且未指定时询问，没有时先确认新子仓库名称再创建；
- 把 Markdown 写入选定子仓库内的 `.md` 文件，完成后只回复实际写入路径。
- 用 `[[笔记名]]` 写子仓库内链接，用 `[[子仓库名:笔记路径]]` 写跨子仓库链接（例如 `[[逆向工程:索引]]`），别名与 `#标题` 写法同样可用。
- 归档/新建 Markdown 笔记时先读取子仓库根目录 `.ink-vault/index.json` 的 `index` 字段获取当前索引名，在末尾加上 `[[当前索引名]]`；如果状态文件不存在，则默认使用 `索引.md` 并在需要时创建它。

因此新会话不需要先探索插件；禁用插件后这段系统提示也会随之移除。

## 总仓库与子仓库管理

可以从三处进入「子仓库管理」：左栏顶部最右侧的 **⋯** 按钮、左栏「子仓库」标题旁的 **新建子仓库** 按钮，或主面板欢迎页的 **新建子仓库** 按钮。弹窗内有两个页签：

- **新建子仓库**：
  - 只填写子仓库名称；创建位置固定为总仓库根目录，没有父文件夹选择。
  - 点「创建并打开」会在 `D:\deepseek\知识库` 内创建同名文件夹并立即选中它。新文件夹为空，不写入任何示例文件。
  - 同名文件夹已存在时报错，不覆盖。名称不能包含路径分隔符或 Windows 非法字符、不能以点开头、不能是 `node_modules` 或系统保留名称（CON/PRN 等）。
- **删除子仓库**：
  - 选择要删除的子仓库（也可以直接在左栏子仓库行的悬停垃圾桶按钮进入并预选该项）。
  - 必须手动输入所选子仓库的文件夹名称才能启用「删除子仓库并移入回收站」。
  - 删除不会直接抹掉数据：整个子仓库文件夹会被移动到总仓库内的隐藏目录 `.ink-vault-trash/<UTC 时间戳>-<子仓库名>`。它不再出现在子仓库列表里；可手动把该文件夹移回总仓库根目录（并重新命名）来恢复，然后在插件里选中它。
  - 如果删除的是当前选中的子仓库，会先让打开的笔记/白板尽量保存，再关闭监听、清空选择并回到总仓库欢迎页；不会自动选中另一个子仓库。
  - Host 端只允许操作总仓库的直接下级文件夹，因此无法通过删除接口删除总仓库本身或总仓库之外的文件。

总仓库根目录本身不提供创建/删除文件的界面，文件读写接口也拒绝把总仓库根当作子仓库使用；直接在总仓库根目录放置的文件不会被显示或编辑。旧工作区里的 `../demo-vault/` 只是遗留示例，因不在固定总仓库内，现在不能直接打开；如需体验示例，可把它手动复制到一个子仓库里。

## 支持的文件

- 在每个子仓库内递归读取 `.md`、`.canvas` 和一些常见图片（`.png .jpg .jpeg .gif .webp .svg .bmp .avif`）。
- 跳过所有以 `.` 开头的目录（如 `.git`、`.obsidian`）、`node_modules`，不扫描二进制文件。
- 只写 `.md` 与 `.canvas` 文本文件，可重命名/删除这三类受支持文件；单文本文件读取上限 4 MB，图片读取上限 30 MB，最多列出 5000 个文件、扫描 3000 个 Markdown 做图谱、递归深度 12。
- 文件删除进入子仓库自己的 `.trash/<时间戳>-<文件名>`；`.trash`、`.git`、`.obsidian` 等隐藏目录不参与列表、图谱与实时监听。

## 数据与隐私

- 不联网、不注册账号；数据只在本机，由本插件的 Host 端读取和写入总仓库内的子仓库文件夹。
- Host 端通过 DSH WebServer 注册 `/ink-vault/api` 路由，沿用 DSH 默认的认证要求；不会把仓库文件发送到其他服务。
- 实时监听通过同源 SSE（`/ink-vault/api/events`）向已认证页面发送变更路径，不发送文件内容；选中子仓库时建立一条子仓库监听连接，另外保持一条总仓库列表监听连接。
- 没有数据库、没有专有格式；卸载或禁用插件后 `.md` / `.canvas` 文件仍然保留。
- 请保护 DSH 的访问权限，不要把 DSH Web 暴露给不受信任的访问者。

## 已知限制

- 不是完整的 Obsidian 替代品：**重命名普通文件不会自动改写其它笔记中的 `[[旧名称]]` 链接，也不会更新白板卡片里的文件路径**，之后可在图谱中看到缺失节点或手动修复引用；例外是重命名共享索引，它会同步改写直接使用旧索引名的 `[[双链]]`（带别名的保留别名，`文件名.md` 形式也保留后缀；带路径的双链不自动改写）。索引名不能包含 `[ ] | #` 等双链特殊字符。暂不支持移动文件到其它文件夹、重命名/删除普通文件夹、回收站恢复界面；没有通用撤销栈（仅白板单次删除可撤销）；Markdown 预览支持表格、任务列表和常见语言代码块轻量高亮，但仍不支持脚注、数学公式、HTML 嵌入、合并单元格，也不支持 Obsidian 的插件与主题生态。
- 总仓库路径在 Host 源码中固定为 `D:\deepseek\知识库`，界面里不能更改；换成其它路径需要修改 `index.js` 中的 `MASTER_ROOT` 并重载插件。子仓库只能是总仓库的直接下级文件夹，不支持在子仓库里再嵌套一个可作为仓库打开的目录。
- 子仓库删除是把整个文件夹移入总仓库的 `.ink-vault-trash`，不是永久抹除也不是系统回收站；插件内没有「恢复子仓库」一键按钮，需要手动把文件夹移回总仓库根目录并在插件中重新选中。
- 总仓库根目录不被当作可编辑仓库，直接放在总仓库根目录的文件不会显示、不可编辑；只能编辑总仓库内的子仓库。
- 官方左栏是单占位内容区：知识库常驻时会替代 DSH 工作区/会话列表，请用左栏底部的「会话 / 显示知识库」切换。折叠成窄图标栏时不显示文件树（空间不足），展开后恢复。
- 外部修改已打开的笔记时，若编辑器有未保存草稿，不会自动覆盖，而是显示重新加载提示；不同编辑器同时写入没有合并/冲突解决。
- 双链解析支持 `[[笔记]]`、别名与标题片段，目标按完整路径、相对路径或文件名匹配（同名取第一个）；不支持块引用嵌入 `![[...]]` 的语义渲染，仅当作普通链接。
- 跨子仓库链接只支持指向笔记（`.md`），不支持跨仓库白板/图片嵌入；总宇宙图谱展示所有子仓库的 Markdown 笔记，星团布局与缩放/旋转视角只保存在当前会话内存中，刷新后重新计算；重命名、移动或删除子仓库文件夹不会改写其他子仓库里的跨仓库链接，会显示缺失节点。
- 图谱是力导向图，先显示在左栏侧栏中，再按需放大到主面板（不是独立窗口），适合几十到几百个节点；没有筛选器或全屏模式（可通过全库搜索定位并高亮星点）。
- 白板支持基础卡片、边与缩放平移；不支持调整卡片尺寸、分组、颜色、嵌入其它 `.canvas`、多选等。边目前统一从右/左连接点出发。
- 预览是轻量自绘 Markdown 渲染器，代码高亮为基础正则着色（非完整语法树）；其他未支持语法会以普通文本显示。草稿在关闭前会尽量保存，但没有并发编辑冲突解决。
- 隐藏目录中的笔记不会被读取；不会跟随符号链接目录。

## 文件结构

| 文件 | 作用 |
| --- | --- |
| `package.json` | 包清单、导出、`engines.dsh`、Client 注入声明 |
| `cordis.patch.yml` | 插入 `ink-vault` 插件行（`@local/ink-vault`） |
| `index.js` | Host 端：固定 `MASTER_ROOT`；通过 `systemPrompt.section` 向所有会话说明知识库用法；注册 `/ink-vault/api`，提供 master / open / create-vault / delete-vault / list / graph / universe / resolve-link / ensure-index-links / read / write / create / rename / delete / raw / events 接口；`graph` 解析跨子仓库链接并汇总外部节点与入链，`universe` 汇总所有子仓库节点、星团与全库边；重命名索引时同步改写其他子仓库的跨仓库引用；强制校验子仓库必须是总仓库直接下级，并提供子仓库级与递归总仓库级实时监听 |
| `client.js` | Client 端：共享 vault store 与子仓库列表；注册 `sidebar.workspaces` 常驻左栏（优先级 -10）、`sidebar.footer.action` 会话切换、`shell.overlay` 全局提示与子仓库管理弹窗、`sidebar.panellist` 入口与 `main` 面板；实现子仓库列表/新建/删除、文件树、总宇宙星团图谱（三维旋转、滚轮/按钮缩放、星团聚焦、点击星点打开）、跨仓库链接跳转与回链、文件重命名/删除、外部变更重载、Markdown 编辑/预览、Canvas 白板 |
| `locale/zh.json`、`locale/en.json` | 插件管理显示的中英文标题与说明 |
| `icon.svg` | 原创「文件夹 + 知识节点」图标 |

## English

**Editing and search.** While typing `[[` in the editor, a wikilink suggestion panel lists current-vault notes (inserted as `[[path/note]]`) and other sub-vaults (inserted as `[[vault:path/note]]`); use ↑/↓ to choose, Enter or Tab to insert, and Esc to close. Preview renders GFM pipe tables, task lists and lightweight syntax highlighting for common languages; `[[#Heading]]` or `[text](#heading)` scrolls to the matching heading in the current preview. The magnifier button at the top of the vault sidebar opens a knowledge-base-wide search across sub-vault names, titles, paths and note bodies; click a result to open the note (saving the current draft first) or use its graph button to locate and highlight that star in the universe.

**Cross-vault links.** Use `[[Sub-vault name:note path]]`, for example `[[逆向工程:索引]]`, `[[读书笔记:专题/摘要|alias]]` or `[[读书笔记:索引#heading]]` (ASCII colon, vault name is case-insensitive, note path is relative to the target sub-vault and may omit `.md`). Plain `[[Note]]` links keep working inside the current sub-vault. Clicking a cross-vault link in preview saves the current draft, switches to the target sub-vault and opens the note; if saving fails, navigation is cancelled and the note stays open with a save error. A persistent hint above the editor shows the syntax, and cross-vault links use a solid underline in preview to distinguish them from local links. **Universe graph.** The sidebar Graph tab and the enlarged graph both render one 3D universe containing every sub-vault. Each sub-vault is a star cluster with its own color, nebula glow and a name/note-count label (empty sub-vaults are included; colors beyond the first seven are generated automatically). Star spacing inside a cluster grows slowly with the note count up to a wider cap; adding or removing a note re-lays out that cluster with the new spacing, and future notes use the same spacing rules. Intra-vault links are solid arcs inside a cluster; cross-vault links are dashed arcs between clusters. The universe slowly auto-rotates; drag empty space to rotate freely, right-drag or Shift-drag to pan, dragging a star rotates the universe just like dragging empty space (stars in the universe are click-only and cannot be dragged away), use the mouse wheel (zooming around the pointer) or the − / % / + controls to zoom between 50% and 320%, and use ⟳ to reset the view. Click a cluster name to focus it and dim the others; click it again or reset to clear the focus. Clicking a star in the small sidebar graph opens the enlarged universe focused on that star; clicking a star in the enlarged universe opens its note and switches sub-vaults when needed. Missing targets appear as dashed stars, dense node labels are trimmed and revealed on hover/focus, and the cluster layout plus zoom are in memory only. Backlinks in preview list cross-vault sources with a sub-vault badge. Changes in other sub-vaults refresh the universe graph and backlinks through the recursive master watcher. Renaming a shared index also rewrites explicit `[[vault:oldName]]` references in other sub-vaults (aliases, headings and `.md` suffixes preserved) without touching their own unqualified index links; failed rewrites are listed in the toast. Sub-vault names cannot contain `[ ] | #`. Cross-vault links only target notes (`.md`), the universe graph shows every sub-vault's Markdown notes with layout kept in session memory, and renaming/moving/deleting a sub-vault does not rewrite links in other sub-vaults.

Knowledge Base (package `@local/ink-vault`) lives in the official DSH left sidebar, replacing the workspace/session list while active. It uses a **fixed master vault + sub-vaults** model: the master path is hard-coded in the Host as `D:\deepseek\知识库` and cannot be changed, renamed, switched or deleted from the UI. Every editable vault is a **direct subfolder (sub-vault)** of that master. The sidebar shows the fixed master header plus a list of sub-vaults; create or delete sub-vaults from the sub-vault manager or the row buttons. Creating asks only for a name and creates the folder inside the master. Deleting asks you to type the sub-vault name and moves the whole folder to `<master>\.ink-vault-trash\<timestamp>-<name>` for manual recovery. The Host rejects file operations whose vault is not a direct child of the master, so the master itself and outside folders are never opened or modified as vaults. The Host also injects a system-prompt section telling every session's agent about the fixed master, the sub-vault rules, and to archive by writing Markdown into a sub-vault without inspecting plugin sources.

Within a selected sub-vault you get the file tree, `[[wikilinks]]` graph, Markdown editing/preview, backlinks and a JSON Canvas whiteboard. Each sub-vault has a shared index (default `索引.md`; the current filename is stored in `.ink-vault/index.json`). Notes created through the plugin automatically link to the current index; opening a sub-vault creates the index if needed, links isolated notes that have no incoming or outgoing links, and repairs stale `[[索引]]` links from older versions or an earlier rename (existing note content is preserved; only the index link is appended or rewritten). You can rename the index from the file tree: the Host updates the stored index name and rewrites direct `[[oldName]]` wiki links pointing to it, preserving aliases (`|…`), headings (`#…`) and optional `.md` suffixes; notes created later use the new name. The index note keeps its content. The graph is a deep-space galaxy network: a near-black sky, fine star dust, tiny glowing stars colored by top-level folder, and low-opacity curved filaments in the same color families. More notes and links build up the galaxy look; links touching the focused node brighten. It uses the dark cosmic palette regardless of the app's light/dark theme. The cluster slowly auto-rotates without pausing when you hover over or click a node; only an actual drag on empty space or a node temporarily pauses it until release. Dragging empty space rotates the cluster (horizontal and vertical), and dragging a node still rearranges it. Nodes have depth, so nearer stars and labels are slightly larger. Files can be renamed and deleted (file deletion moves to that sub-vault's `.trash`). In the graph tab, clicking a node in the sidebar opens an enlarged copy in the main panel focused on that node; the expand button also opens it. Clicking a node in the enlarged graph opens its note, dragging a star rotates the universe, and the Back button returns to the previously open note. Recursive `fs.watch` + SSE keeps the selected sub-vault live, and a recursive master watch keeps the sub-vault list, universe and backlinks current. Use **Sessions** at the bottom of the sidebar to reach the official DSH session list and **Show Knowledge Base** to return. Requires DSH `^0.4.0-rc.1`. Limitations: the master path is hard-coded; only direct child sub-vaults are supported (no nested vaults), root-level files in the master are ignored; renaming a normal note does not rewrite `[[wikilinks]]` or whiteboard file paths (renaming the shared index does rewrite direct links to it, except path-qualified links); no file move, folder rename/delete, or in-app restore for trash; Markdown preview supports GFM tables, task lists, lightweight code highlighting and heading anchors but not footnotes, math or embedded HTML; MVP whiteboard interactions. The legacy `../demo-vault` sits outside the fixed master and is not opened by this plugin.

---

## 点个 Star / Star the project

如果 InkVault 对你有帮助，欢迎给项目点一个 **⭐ Star**，或分享给同样使用 DeepSeek Harness 的朋友。遇到问题或有功能建议，欢迎提 Issue；也欢迎 Fork 后提交 PR。

If InkVault is useful to you, please consider giving it a **⭐ Star**, sharing it with other DeepSeek Harness users, or opening an issue / PR with feedback and improvements.
