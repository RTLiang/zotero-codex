# Codex for Zotero

[![最新版 XPI 下载量](https://img.shields.io/github/downloads/RTLiang/zotero-codex/latest/total?filter=*.xpi)](https://github.com/RTLiang/zotero-codex/releases/latest)

[English](README.md) · 简体中文

在 Zotero 里读论文，让 Codex 陪你一起追问。

![Codex for Zotero：阅读 IceCube 论文，讨论其科学突破与诺奖意义](docs/images/hero-zh.png)

## 安装

1. 安装 [Codex CLI](https://learn.chatgpt.com/docs/codex/cli)，运行 `codex login` 登录。
2. 从[最新 Release](https://github.com/RTLiang/zotero-codex/releases/latest) 下载 **.xpi** 文件。
3. 在 Zotero 10 中打开 **工具 → 插件**，点击齿轮按钮，选择 **Install Plugin From File…（从文件安装插件）**，选中下载的 XPI。
4. 重启 Zotero，选中文献或打开 PDF，点击右侧边栏的 **Codex** 图标。

如果未自动找到 Codex，在 **Zotero 设置 → Codex** 中填写可执行文件的绝对路径。

## 简介

阅读文献时，可以直接在 Zotero 中与 Codex 讨论。需要时附上题录信息、摘要或 PDF 选中文本，也能在 Codex Desktop、命令行或本侧栏继续已有对话。

默认沿用你现有的 Codex 登录状态，对话可在本机的 Codex 应用之间继续；也可以在 Zotero 设置中选择独立存储。chatgpt.com 上的 ChatGPT 对话与 Codex 对话分开保存，不会显示在这里。

## 看看实际效果

### 对照图表，理解证据

直接追问图里的坐标、曲线与结果，点击回答中的引用，回到 PDF 的对应位置。

![中文 Zotero 侧栏对照 IceCube 原文解释图 4](docs/images/figures-zh.png)

### 从公式到理解

在原文旁边讨论数学含义，公式以数学排版呈现。

![中文 Zotero 侧栏解释论文中的中微子幂律能谱](docs/images/math-zh.png)

IceCube 截图使用 [IceCube 合作组 2013 年的论文](https://arxiv.org/abs/1311.5238)，展示 Zotero 中真实生成的 Codex 对话。这篇论文是 Francis Halzen 获得 2026 年诺贝尔物理学奖所表彰研究中的重要工作之一；委员会评价的来源是 [Fermilab 转载的瑞典皇家科学院公告](https://news.fnal.gov/2026/10/nobel-prize-in-physics-awarded-to-francis-halzen-for-groundbreaking-neutrino-research/)。

### 从公式追问数学突破

对照原文中的定理与不等式，追问公式的含义，以及这项工作的数学意义。

![中文 Zotero 侧栏讨论王虹与 Joshua Zahl 的 Kakeya 论文公式 (1.1)，以及王虹获菲尔茨奖的原因](docs/images/kakeya-zh.png)

这组公式截图使用[王虹与 Joshua Zahl 的 Kakeya 论文（2025）](https://arxiv.org/abs/2502.17655)。获奖背景可参阅 [IMU 公布的 2026 年菲尔茨奖官方评价](https://www.mathunion.org/imu-awards/fields-medal/fields-medals-2026)。

### 边调整，边理解

像平常一样提问，例如：

> 每轮分别保留 60% 和 90%，几轮后剩余量会差多少？

当交互能帮助理解回答时，Codex 可以直接在对话里给出图表、滑块或计算器。调整控件、对比结果，再围绕当前数值继续追问。简单问题保持简短，也可以明确要求只用文字回答。

## 功能

- 在 Zotero 文献详情和 PDF 阅读器旁边打开 Codex 侧栏。
- 搜索、打开并继续已有对话，实时查看回复和执行状态。
- 从当前文献开始新对话，也可以回到之前的对话。
- 回答区只显示正文，不重复显示头像或 Codex 署名；输入栏按钮使用固定正圆尺寸并统一垂直基线。
- 对话正文支持拖选文字并复制选中的片段。
- 安全渲染 Markdown 正文：支持 1–6 级标题、引用、分隔线、列表与任务列表、表格、强调、删除线、链接、代码块和常用 LaTeX 数学表达式。
- 普通提问也可以自然带出交互图表、滑块或计算器，用于解释机制、比较方案或观察参数变化。生成的视图在本地隔离环境中运行，后续追问会自动附带最近四个视图保存的控件状态。
- 点击回答中的页码、章节、图、表、公式和原文引用，回到当前 PDF 的对应位置；引用标签跟随回答语言。匹配 Zotero 已保存文献的链接会打开本地 PDF 或对应条目。
- 发送第一条消息时才会创建对话；有论文标题时会将其用作初始标题，首次回复后再结合论文信息、提问和回答生成包含论文方法或主题的简短标题。手动修改的标题会保留。
- 回答期间可以切换或新建对话，原回答会在后台继续运行；切回后恢复生成进度和停止按钮。后台回答完成后弹出桌面通知，点击可返回对应对话。
- 单击上传的图片、生成图片或待发送缩略图可放大预览，按 Esc、点击空白处或关闭按钮即可返回对话。
- 每篇文献都会记住对应的对话；切换文献时可以接着上次的讨论继续。
- 可搜索最近的对话，也可以只查看当前文献的对话。
- 可在设置中修改 Codex 程序路径或重新连接。
- 可选择显示执行详情，例如工具调用、文件变更和思考摘要；默认关闭。
- 可从“＋”选择图片、粘贴截图或拖入图片；发送前可预览和移除，图片会随对话发送。
- 可从“＋”选择“生成图片”，输入示意图需求后发送；侧栏会在对话中直接显示 Codex 生成的图片。也可手动输入 `$imagegen` 调用同一功能。
- 在 **Zotero 设置 → Codex → 界面 → 语言** 中，可选“跟随 Zotero”“English”或“简体中文”。默认跟随 Zotero；手动选择会改变插件界面、PDF 选区按钮、通知和错误信息的语言，Zotero 本身的语言保持不变。
- 在输入框下方为当前对话选择账号可用的模型和思考强度。模型支持时，可选择“标准”或“Fast”。生成回复期间更改设置会从下一条回复生效。
- 在 **Zotero 设置 → Codex** 中，为本插件的新对话设置默认模型、思考强度和 Fast 模式，也可以刷新模型列表。
- 可以复制用户和助手的消息。
- 可编辑已有消息：修改最后一条消息会更新当前对话；修改较早的消息会另开分支，保留后续内容。
- 每条消息自动附带可用的题录信息、本地 PDF 路径，以及相关 PDF 摘录或摘要。
- 发送请求时，如果当前 Codex 环境中的 OpenAI 官方 Zotero 技能已启用且可用，会自动加载它，用于搜索本地文献、读取索引全文、导出 BibTeX、插入引用键和导入参考文献；不可用时继续普通对话。
- 在 PDF 中选中文字后，当前选区会自动出现在输入框中并附到下一条消息；新的选区会替换旧的当前选区。“添加到 Codex”可把选区固定下来，以便继续选择并附加多个片段。
- 主界面只保留对话，模型、思考强度和权限位于输入框下方；连接与显示选项放在设置中，技能通过 `/` 菜单调用。支持停止回答及处理命令、文件和权限确认。
- 输入 `/` 浏览命令与已启用的技能；`/skills` 可搜索可用技能，选中后插入 `$技能名`，也可直接输入 `/技能名 你的请求` 调用。↑/↓ 选择，Enter 或 Tab 确认，Escape 关闭菜单。`/model` 打开模型设置，`/new` 新建对话，已有回答继续在后台生成。
- `/approvals` 打开底部权限面板，可调整审批策略（`untrusted`、`on-request`、`never`）、审批者（自己或自动审核）、文件访问和联网权限。设置从下一条回复生效，已有对话也适用。默认使用 `on-request`、自动审核、`read-only`，并允许联网；`never` 会拒绝需要审批的操作，完全访问允许修改文件和联网。插件本身不直接改写 Zotero 条目。

## 代理、路径与独立存储

打开 **Zotero 设置 → Codex**。

- **代理模式**：默认继承 Zotero 进程环境，也可选择直连或手动填写 HTTP/HTTPS/SOCKS5 代理。桌面启动的 Zotero 未必继承终端代理。手动模式覆盖所有大小写代理变量；直连模式清空这些变量并绕过所有主机。请填写实际 Codex 可执行文件的路径，自定义包装脚本可能覆盖这里的设置。
- **Codex 可执行文件**：填写绝对路径，或留空自动查找。
- **Codex 存储目录**：留空保留现有共享存储。点击“使用 Zotero 专用目录”会填入 `<Zotero 数据目录>/codex-sidebar/runtime`，对话保存在其 `sessions/` 内，SQLite 数据库也在此目录。配置和技能同样独立。修改工作目录不会迁移对话；旧对话不会被移动，切回原存储即可继续。
- **工作目录**：留空沿用 PDF 所在目录；填写后，每篇论文的新对话使用 `papers/<paper-key>` 子目录。已有对话保留原工作目录。

请在所有回复（包括后台回复）和请求结束后保存。侧栏会重新连接，将未发送的文字和图片草稿保留在原论文下。重连期间切换论文或打开新阅读器，恢复后会显示最新选择的论文。每个存储目录独立保存论文与对话的绑定关系。

新目录需要登录。可以在保存时勾选“首次导入已有的本机 Codex 登录”，只复制本机 `auth.json`，不覆盖已有文件。此操作不会持续同步凭据，之后可能需要重新登录；仅存在于系统钥匙串中的登录不能通过该方式导入。也可在终端指定目录后登录：

```sh
CODEX_HOME="/absolute/path/to/codex-storage" codex login
```

Windows PowerShell 中，先设置 `$env:CODEX_HOME = "C:\absolute\path\to\codex-storage"`，再运行 `codex login`。其他 Codex 应用需要使用同一目录才能看到这些对话。该目录包含登录和对话数据，应保持私有并避免云同步。

## 环境

- Zotero 10.0.x；manifest 明确限定为 `10.0.*`。
- 已安装 Codex CLI，并完成 `codex login`
- 交互视图需要 Codex CLI 支持实验性动态工具；如果旧对话创建时没有这个工具，请新建对话。
- [OpenAI 官方 CLI 文档](https://learn.chatgpt.com/docs/codex/cli)推荐独立安装器，并提供 npm/Homebrew 安装选项。安装路径由安装方式和前缀决定，并非统一固定目录。
- 官方独立安装器：macOS/Linux 默认 `~/.local/bin/codex`；Windows 默认 `%LOCALAPPDATA%\Programs\OpenAI\Codex\bin\codex.exe`。自动检测也支持 `CODEX_INSTALL_DIR` 自定义目录。
- macOS/Linux 会搜索继承的 PATH、`NPM_CONFIG_PREFIX` / `npm_config_prefix` 下的 `bin/codex`，以及常见 Homebrew、Linuxbrew 和用户安装目录。nvm/fnm 等安装若已加入 Zotero 继承的 PATH，也可被发现；否则在设置中填写绝对路径。
- macOS 会自动探测 `/opt/homebrew/bin/codex`、`/usr/local/bin/codex` 等常见位置；也可在 **Zotero 设置 → Codex** 中填写绝对路径。
- Windows 会检测 PATH、`%APPDATA%\npm`、用户目录下的 `.cargo\bin` 和 `.local\bin`。npm 安装产生的 `codex.cmd` 会解析为包内的原生 `codex.exe`；也可在 **Zotero 设置 → Codex** 中填写 `codex.exe` 或 `codex.cmd` 的绝对路径。安装 Codex 或更改环境变量后重启 Zotero，使它继承最新环境变量。

## 从源码构建

首次构建时，先用 `npm ci` 安装依赖。以下命令在项目目录中运行。

```bash
npm ci
npm test
npm run check
npm run build
```

构建时会将 `src/` 中的 TypeScript 源码编译为 `content/*.js`，再打包为 XPI。编译生成的 JavaScript 文件不纳入版本控制。

随后在 Zotero 中打开“工具 → 插件”，点击齿轮按钮，选择“Install Plugin From File…”，安装 `dist/` 中当前版本的 XPI。选中文献或打开 PDF 后，点击右侧边栏中的 Codex 图标。

版本号使用 `年份.当年第几天.当天小版本号`。Release 工作流会按 UTC 日期自动递增版本号。

## 贡献与验证

修改运行时行为前，请阅读 [AGENTS.md](AGENTS.md) 和[原生验证技能](.cursor/skills/verify-zotero-codex/SKILL.md)。所有测试都必须遵守其中的[贡献者隐私规则](.cursor/skills/verify-zotero-codex/SKILL.md#contributor-privacy)：使用虚构身份和可丢弃的测试数据，原始证据只保留在本机，分享前检查脱敏副本。提示词、日志、截图、PR 报告和提交元数据不得泄露个人绝对路径、私人账号信息或凭据。共享说明和报告中的路径使用仓库相对路径或占位符。

## CI/CD

推送到 `main` 或创建 Pull Request 时，GitHub Actions 会自动执行静态检查、测试、XPI 构建和压缩包完整性检查，并保留 14 天的 CI 构建产物。仅修改文档、测试、验证工具、预览文件或 GitHub 工作流的推送不会触发发版。其他推送到 `main` 的改动会触发 Release 工作流；它会重新执行检查，然后自动生成下一个 `年份.当年第几天.当天小版本号` 版本、构建 XPI、创建带版本 tag 的 GitHub Release、计算 SHA-256，并更新 `updates.json` 和两个版本字段，供 Zotero 自动更新使用。发布标题只包含版本号。无需手动改版本号或推送 tag。

## 隐私与权限

侧栏会自动附带当前文献，“＋”菜单没有关闭此功能的选项。发送消息时，插件会将可用的题录信息、本地 PDF 路径、相关 PDF 摘录和暂存选区交给 Codex。发送前可以移除选区和图片。登录和网络请求由 Codex CLI 处理。只有明确勾选“首次导入已有的本机 Codex 登录”时，插件才会在本机复制 `auth.json` 到指定目录，设置私有文件权限且不覆盖已有文件；插件不会解析或记录文件内容。

生成的交互视图无法访问网络、本地文件或 Zotero API；保存的控件数值会作为应用上下文随后续消息发送。

请注意：这是本机集成，不是把 ChatGPT 网站嵌入 Zotero；`codex app-server` 仍属于实验性接口，Codex CLI 大版本升级后可能需要同步更新协议字段。

## 实现依据

- [Zotero 10 for Developers](https://www.zotero.org/support/dev/zotero_10_for_developers)
- [Zotero 7+ bootstrapped plugin 与 ItemPaneManager 文档](https://www.zotero.org/support/dev/zotero_7_for_developers)
- [LLM for Zotero](https://github.com/yilewang/llm-for-zotero)：参考本机 `codex app-server` 进程桥接
- [zotero-translate](https://github.com/dingdinglz/zotero-translate)：参考 PDF 阅读器事件和 Zotero 原生面板生命周期

## 开发与诊断

`npm run check` 编译 TypeScript 源码并检查类型、插件清单和脚本语法。`npm run check:migration` 单独检查迁移前后的构建结果是否等价。`npm test` 覆盖对话历史、Zotero 上下文转换、交互视图状态和 CLI 路径检测。若侧栏提示找不到 Codex CLI，可先在终端运行：

```bash
# macOS / Linux
which codex
codex --version
codex login status
```

```powershell
# Windows PowerShell
Get-Command codex
codex --version
codex login status
```

也可在 Zotero 的开发者控制台检查 `Zotero.CodexSidebar.connected` 和 `Zotero.CodexSidebar.binaryPath`。

## 前端预览

运行 `npm run preview`，打开 `http://127.0.0.1:4318`。预览使用实际侧栏代码和模拟对话，不会启动 Codex，也不会访问 Zotero 文献库。添加 `?width=320&theme=dark` 可检查窄栏和深色样式。预览文件不会打进 XPI。

布局采用 ChatGPT for Chrome 的对话侧栏思路；中性色面板与设置分组参考 [Magpie 前端](https://github.com/yetone/magpie/tree/main/internal/gui/assets)，按 Zotero 的窄栏调整。
