# Codex for Zotero

[![Latest release XPI downloads](https://img.shields.io/github/downloads/RTLiang/zotero-codex/latest/total?filter=*.xpi)](https://github.com/RTLiang/zotero-codex/releases/latest)

English · [简体中文](README.zh-CN.md)

Read papers with Codex beside you, right inside Zotero.

![Codex for Zotero: reading IceCube research and discussing its Nobel significance](docs/images/hero-en.png)

## Installation

1. Install [Codex CLI](https://learn.chatgpt.com/docs/codex/cli) and run `codex login`.
2. Download the **.xpi** file from the [latest release](https://github.com/RTLiang/zotero-codex/releases/latest).
3. In Zotero 10, open **Tools → Plugins**, click the gear button, and choose **Install Plugin From File…**. Select the downloaded XPI.
4. Restart Zotero, select a paper or open a PDF, then click the **Codex** icon in the right sidebar.

If Codex is not found automatically, enter its absolute executable path under **Zotero Settings → Codex**.

## About

Read a paper in Zotero and discuss it with Codex in the same window. Add citation details, the abstract, or selected PDF text when useful, then continue the conversation in Codex Desktop, the command line, or this sidebar.

By default, conversations use your existing Codex sign-in and remain available across Codex apps on this computer. You can opt into dedicated storage in Zotero preferences. ChatGPT conversations on chatgpt.com are separate and do not appear here.

## A closer look

### Read the evidence

Ask what a figure shows, discuss the results, and follow citations back into the PDF.

![English Zotero sidebar explaining Figure 4 beside the original IceCube plot](docs/images/figures-en.png)

### Work through the math

Explore equations with formatted mathematics while keeping the original paper in view.

![English Zotero sidebar explaining the paper's power-law neutrino spectrum](docs/images/math-en.png)

The IceCube screenshots show real Codex conversations in Zotero with [IceCube Collaboration's 2013 paper](https://arxiv.org/abs/1311.5238), part of the research recognized by Francis Halzen's 2026 Nobel Prize in Physics. The committee's description comes from the [Royal Swedish Academy of Sciences announcement, reproduced by Fermilab](https://news.fnal.gov/2026/10/nobel-prize-in-physics-awarded-to-francis-halzen-for-groundbreaking-neutrino-research/).

### From a formula to a breakthrough

Ask what a theorem's estimate means and why the underlying work matters.

![English Zotero sidebar discussing equation (1.1) in Wang and Zahl's Kakeya paper and Hong Wang's Fields Medal](docs/images/kakeya-en.png)

This walkthrough uses [Hong Wang and Joshua Zahl's Kakeya paper (2025)](https://arxiv.org/abs/2502.17655). The award background is documented in the [IMU's official 2026 Fields Medal citations](https://www.mathunion.org/imu-awards/fields-medal/fields-medals-2026).

### Explore how things change

Ask a question such as:

> How does retaining 60% versus 90% each round affect what remains after several rounds?

When an interactive view helps explain the answer, Codex can include a chart, slider, or calculator in the conversation. Adjust the controls, compare the results, and ask a follow-up using the current values. Simple questions stay concise, and you can ask for a text-only answer.

## Features

- Works in Zotero's item details pane and PDF reader.
- Find, search, open, and continue conversations, with live responses and activity updates.
- Switch chats or start a new one while a reply runs in the background. Returning to a running chat restores its progress and Stop button. Background replies show a desktop notification when ready; click it to return to the chat.
- Start a conversation from a paper or return to one you already started.
- Replies omit repeated avatars and Codex labels. The composer uses aligned, circular buttons of a consistent size.
- Drag to select and copy part of a message.
- Render Markdown headings, blockquotes, lists, task lists, tables, emphasis, strikethrough, links, code blocks, and common LaTeX expressions.
- Interactive charts, sliders, and calculators can accompany ordinary explanations when they help you understand a mechanism, compare alternatives, or explore parameter changes. Generated views run locally in isolated frames, and follow-up questions include saved control state from the latest four views.
- Follow page, section, figure, table, equation, and original-passage citations into the current PDF. Citation labels follow the answer's language. Links matching papers saved in Zotero open their local PDF or library item.
- A new conversation is created when you send the first message. Its initial title uses the paper title when available. After the first reply, Codex uses the paper context, request, and answer to generate a short title identifying the paper's method or topic. Manually changed titles are preserved.
- Each paper remembers its conversation. Switching papers returns you to the conversation you used for that paper.
- Search recent conversations or filter the list to the current paper.
- The main view contains the chat, with model, reasoning effort, and permissions below the composer. Open **Zotero Settings → Codex** to set the executable path, reconnect, or adjust display options. Skills are invoked through the `/` menu.
- Show activity details such as tool use, file changes, and reasoning summaries; off by default.
- Add images from the “+” menu, paste screenshots, or drag them into the message. Preview or remove images before sending.
- Click an image thumbnail before sending, an attached image, or a generated image to enlarge it. Press Esc, click the empty area, or use the close button to return to the chat.
- Choose “Generate image” or type `$imagegen` to request images; generated images appear directly in the conversation.
- Under **Zotero Settings → Codex → Interface → Language**, choose **Follow Zotero**, **English**, or **简体中文**. The plugin defaults to following Zotero; an explicit choice changes only this plugin's interface, PDF selection button, notifications, and errors.
- Use the controls below the composer to choose a model and reasoning effort for the current chat. Select Standard or Fast when supported. Changes made while a reply is running take effect from the next reply.
- Under **Zotero Settings → Codex**, set the default model, reasoning effort, and Fast mode for new chats or refresh the model list.
- Copy messages. Editing your latest message updates the conversation; editing an earlier message starts a branch so later replies remain available.
- Messages automatically include available paper metadata, the local PDF path and relevant PDF excerpts or the abstract.
- Automatically load the enabled, available official OpenAI Zotero skill to search papers, read indexed text, export BibTeX, insert citation keys, or import references. Normal chat continues when the skill is unavailable.
- Selected PDF text is attached to the next message. A new selection replaces the current selection; “Add to Codex” pins a selection so you can include several passages.
- Stop a running response and handle command, file, and permission approvals in the sidebar.
- Type `/` to browse commands and enabled skills. `/skills` searches available skills; selecting one inserts `$skill-name`, and `/skill-name your request` invokes it directly. Use ↑/↓ to choose, Enter or Tab to select, and Escape to close the menu. `/model` opens model settings and `/new` starts a chat while existing replies continue.
- `/approvals` opens the bottom permission panel for approval policy (`untrusted`, `on-request`, `never`), reviewer (you or automatic review), file access, and network access. Changes apply to the next reply, including in existing chats. Defaults are `on-request`, automatic review, `read-only`, and network access enabled. `never` denies actions that require approval; full access allows file changes and network access. The plugin itself does not directly modify Zotero items.

## Proxy, paths and dedicated storage

Open **Zotero Settings → Codex**.

- **Proxy mode:** inherit Zotero's environment (the default), connect directly, or specify an HTTP/HTTPS/SOCKS5 proxy. Desktop Zotero may not inherit terminal proxy variables. Manual mode overrides all uppercase/lowercase proxy variables; direct mode clears them and bypasses every host. Use the actual Codex executable: a custom wrapper can override these choices.
- **Codex executable:** an absolute path, or leave blank for auto-detection.
- **Codex storage directory:** leave blank to keep existing shared storage. **Use dedicated Zotero directories** fills `<Zotero data directory>/codex-sidebar/runtime`. Its `sessions/` folder and SQLite state are kept there; changing the working directory alone does not relocate sessions. Configuration and skills are also separate. Existing chats are not moved: switch back to their storage directory to continue them.
- **Working directory:** leave blank to use the paper's PDF directory. When configured, new chats use separate `papers/<paper-key>` subdirectories. Existing chats retain their original working directory.

Save after all replies, including background replies, and requests have finished. The sidebar reconnects and preserves unsent text/images with their original paper. If you switch papers or open another reader while it reconnects, the sidebar restores the latest selection. Paper-to-chat bindings are maintained separately for each storage directory.

A new storage directory needs its own login. Optionally check **Import existing local Codex login once** when saving: this copies only the local `auth.json` without overwriting an existing login. It does not continuously synchronize credentials; reauthentication may be required later. Keyring-only logins cannot be imported this way. Alternatively, sign in using that directory:

```sh
CODEX_HOME="/absolute/path/to/codex-storage" codex login
```

In Windows PowerShell, set `$env:CODEX_HOME = "C:\absolute\path\to\codex-storage"` before running `codex login`. Other Codex apps only see these chats when configured to use the same storage directory. Keep the directory private and out of cloud sync because it contains login credentials and conversation data.

## Requirements and CLI detection

- Zotero 10.0.x; the manifest limits compatibility to `10.0.*`.
- Codex CLI installed and authenticated with `codex login`.
- Interactive views require experimental dynamic-tool support in Codex CLI. Start a new chat if an existing chat was created without that tool.
- The [official Codex CLI documentation](https://learn.chatgpt.com/docs/codex/cli) provides standalone, npm, and Homebrew installation options. The executable location depends on the installation method and prefix.
- Standalone installer defaults: `~/.local/bin/codex` on macOS/Linux; `%LOCALAPPDATA%\Programs\OpenAI\Codex\bin\codex.exe` on Windows. Custom `CODEX_INSTALL_DIR` locations are also detected.
- macOS/Linux detection searches the inherited PATH, `bin/codex` under `NPM_CONFIG_PREFIX` or `npm_config_prefix`, and common Homebrew, Linuxbrew, and user installation directories. macOS includes `/opt/homebrew/bin/codex` and `/usr/local/bin/codex`. nvm/fnm installations are detected when their directories are in Zotero's inherited PATH; otherwise, enter the executable's absolute path in settings.
- Windows detection also searches `%APPDATA%\npm`, `.cargo\bin`, and `.local\bin` under your user directory. npm's `codex.cmd` shim is resolved to the package's native `codex.exe`. You can enter either path in settings. Restart Zotero after installing Codex or changing environment variables.

## Build from source

To build from source, run these commands in the project directory and install the resulting XPI from `dist/`:

```bash
npm ci
npm test
npm run check
npm run build
```

The sidebar runtime is TypeScript under `src/`. `npm run build` compiles it to `content/*.js` and packages the XPI. Built JavaScript is not tracked, so run `npm ci` once before the other commands.

Versions follow `year.day-of-year.daily-revision`. The release workflow increments versions using the UTC date.

## Contributing and verification

Read [AGENTS.md](AGENTS.md) and the [native verification skill](.cursor/skills/verify-zotero-codex/SKILL.md) before changing runtime behavior. Follow its [contributor privacy rules](.cursor/skills/verify-zotero-codex/SKILL.md#contributor-privacy) for all tests: use synthetic identities and disposable fixtures, keep raw evidence local, and inspect sanitized copies before sharing. Prompts, logs, screenshots, PR reports, and commit metadata must not disclose personal absolute paths, private account information, or credentials. Use repository-relative paths or placeholders in shared instructions and reports.

## Frontend preview

Run `npm run preview` and open `http://127.0.0.1:4318`. This uses the production sidebar renderer with simulated conversations and responses; it never starts Codex or accesses your Zotero library. Add `?width=320&theme=dark` to inspect a narrow, dark sidebar. Preview files are excluded from the XPI.

The layout follows a conversation-focused Chrome sidebar. Neutral surfaces and grouped settings draw on [Magpie's frontend](https://github.com/yetone/magpie/tree/main/internal/gui/assets), adapted to Zotero's narrow pane.

## CI and releases

Pushes to `main` and pull requests run syntax checks, tests, XPI builds, and archive integrity checks. CI artifacts are retained for 14 days. Pushes that change only documentation, tests, verification tools, preview files, or GitHub workflows do not trigger a release. For other pushes to `main`, the release workflow reruns the checks, generates the next version, builds the XPI, publishes a tagged GitHub Release, calculates SHA-256, and updates `updates.json` and the version fields for Zotero's automatic updates. Release titles contain only the version number. Manual version bumps and tag pushes are unnecessary.

## Privacy and permissions

The sidebar automatically includes the current paper in each message. The “+” menu has no switch for this. When you send a message, Codex receives available metadata, the local PDF path, relevant PDF excerpts and any selected passages. You can remove selected passages and images before sending. Authentication and network requests are handled by Codex CLI. Only the explicitly selected one-time login import copies `auth.json` locally into the chosen storage directory (private file permissions, no overwrite); the plugin does not parse or log its contents.

Generated interactive views cannot access the network, local files, or Zotero APIs. Their saved control values are included with follow-up messages as application context.

This is a local integration. It does not embed the ChatGPT website. The `codex app-server` interface is experimental, so major CLI updates may require protocol adjustments.

## Implementation references

- [Zotero 10 for Developers](https://www.zotero.org/support/dev/zotero_10_for_developers)
- [Zotero bootstrapped plugins and ItemPaneManager](https://www.zotero.org/support/dev/zotero_7_for_developers)
- [LLM for Zotero](https://github.com/yilewang/llm-for-zotero): local `codex app-server` process integration.
- [zotero-translate](https://github.com/dingdinglz/zotero-translate): PDF reader events and native pane lifecycle.

## Development and troubleshooting

`npm run check` compiles and type-checks the TypeScript sources, validates the manifest, and checks script syntax. The historical pre-migration equivalence check is available separately as `npm run check:migration`. `npm test` covers chat history, Zotero context conversion, interactive UI state, and CLI discovery. If the sidebar cannot find Codex, check the executable and authentication in your terminal:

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

You can also inspect `Zotero.CodexSidebar.connected` and `Zotero.CodexSidebar.binaryPath` in Zotero's developer console.
