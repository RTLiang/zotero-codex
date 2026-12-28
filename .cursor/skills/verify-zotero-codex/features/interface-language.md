# Interface language

The plugin offers Follow Zotero, English, and 简体中文 for its own controls. The choice is saved independently of Zotero's application language and does not set the language of model replies.

## Sub-features

- `native-preferences-choice` switches Codex's native preferences and open sidebar without requiring Save and reconnect.
- `follow-host` restores Zotero's application locale and persists the selected mode.
- `reader-entry` applies the same choice in the PDF reader's item pane.
- `localized-feedback` covers local errors, PDF-selection popup labels and background notification titles.

## How to get to it (user POV)

- Open Zotero Settings → Codex → Interface → Language.
- Select Follow Zotero, English, or 简体中文. Reopen the sidebar to confirm the choice persisted. Repeat in the PDF reader's sidebar.

## Driving it with control.mjs and native app control

- Launch a fresh isolated profile or reuse the healthy owned session during combined maintenance, then run doctor. Reuse the existing fixture; seed a disposable paper only in a fresh run. Select its visible row, and open the Codex sidenav. Capture `snapshot language-before --run "$verify_run"` and check the host chrome language separately.
- Open Zotero Settings → Codex. Use `select '#codex-setting-language' zh-CN --window preferences --run "$verify_run"`. Capture the preferences and the open sidebar. The plugin controls should switch to Chinese while Zotero chrome stays in its original language.
- Compare the model and Fast help text alongside the model, reasoning and Fast labels in Chinese and English. Scroll the preferences page to inspect these controls.
- Capture the open sidebar’s localized title and composer placeholder in the main window, then return to Zotero Settings → Codex. Switch to `en-US`; capture the same controls in English. Use `read` only to inspect the stored `extensions.zotero.codexSidebar.language` preference independently, not to change it.
- Compare an existing synthetic chat name with a blank New chat: language changes preserve the name and localize only the fallback. Check both the picker header and native Codex section summary. A named chat alone cannot prove fallback translation.
- In each explicit language, enter an unknown slash command and press Enter; capture its localized error without sending a model turn. Share the paper-selection proof to inspect Add to Codex and its added/duplicate feedback, and the background-chat proof to inspect notification titles. Report those branches separately if native selection or notification delivery is unavailable.
- Repeat with `auto` and confirm the saved preference and the restored host-language strings.
- For the reader entry, reuse the already seeded PDF and owned profile during combined maintenance; otherwise launch a fresh isolated profile and seed/open a disposable PDF through the main skill. Do not seed or prove twice in the same run. Switch the language in Zotero Settings → Codex while the PDF reader is open, capture its plugin strings, and verify the stored choice. Keep the PDF fixture and profile disposable.
- Run cleanup after a standalone check; during combined maintenance, leave final teardown to its coordinator. Keep the screenshots, DOM snapshots, action log, and independent preference observation outside `scratch/`.

## Gotchas

- UI labels use stable `data-zcs-l10n-id` attributes. Explicit language removes native `data-l10n-id`, so selectors based only on that attribute fail after switching.
- A translated empty state or settings page proves interface strings only; it does not prove a model's reply language.
- A screenshot after a switch does not prove persistence. Reopen the view and inspect the saved preference.
- Library and PDF-reader sidebars are separate native entry points; report either one as unverified when it was not driven.
