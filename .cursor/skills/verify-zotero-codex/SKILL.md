---
name: verify-zotero-codex
description: Verify Codex for Zotero in the real Zotero 10+ desktop sidebar on macOS. Use after changing sidebar controls, paper context, conversations, attachments, or connection preferences, and when reproducing a native plugin bug.
---

# Verify Codex for Zotero

Read [features/README.md](features/README.md), then the feature being changed. The primary application is a bootstrapped Zotero plugin. `npm run preview` is a secondary browser layout preview with simulated data. It cannot prove native installation, PDF selection, real conversations, or storage behavior.

## Contributor privacy

These rules apply to everyone running this skill, feature recipes, unit tests, or other project checks.

- Use synthetic names and disposable fixtures. Keep private papers, personal library data, and unrelated chats out of test prompts and captures. Before a real model request, inspect its paper context, attachments, and message for personal information; use a fixture without personal metadata.
- Keep machine-specific absolute paths local when a command needs them. In shared commands, output, reports, and links, use repository-relative paths or placeholders such as `<repo>`, `<profile>`, and `<codex-storage>`. Never disclose a contributor's home directory, local username, hostname, or private account details. Git commits may use the contributor's configured Git name and email.
- Raw helper output is private: `instance.json`, doctor results, action records, DOM snapshots, logs, and screenshots can contain absolute paths or account information even in an isolated profile. Keep originals local and out of Git and CI uploads. Cleanup removes scratch state; it does not sanitize surviving evidence.
- Before sharing evidence in a chat, issue, PR, or CI artifact, inspect every text file and screenshot. Create a separate sanitized copy, replace personal paths and identifiers consistently, and crop or redact visible account information. Check filenames, link targets, embedded metadata, and archives too. Never capture, print, send, or upload credentials or `auth.json` contents.
- Share only the inspected, sanitized copies. Preserve actions, assertions, failures, and results when redacting. If an artifact cannot be shared safely, omit it and state the verification result and evidence limitation without including personal information.

## Launch

Run from the repository root. Prerequisites are Node 20 or later, npm, `zip`, macOS, and Zotero 10.0 or later. The helper defaults to `/Applications/Zotero.app/Contents/MacOS/zotero`; set `ZOTERO_BIN` to another installation's executable if necessary. `VERIFY_CODEX_BIN` can select the actual Codex executable. Otherwise the helper uses `which codex`, and the plugin retains its normal auto-detection fallback.

The check step compiles TypeScript and validates packaging and locales. `launch` runs `npm ci` when TypeScript is absent, recording it in `check.log`. The historical migration equivalence check is separate (`npm run check:migration`); intentional runtime changes require behavioral verification instead of equality with the pre-migration build. Frame controls can be addressed with `iframe-selector >>> control-selector`, using the same actual input events and pointer actions.

```sh
verify_control="$PWD/.cursor/skills/verify-zotero-codex/scripts/control.mjs"
verify_run="$PWD/output/verification/$(date -u +%Y%m%dT%H%M%SZ)-permissions"
"$verify_control" launch --run "$verify_run"
"$verify_control" doctor --run "$verify_run"
```

`launch` runs the repository's `npm run check` and `npm run build`, installs that XPI in a new profile, and starts Zotero with separate-process environment `MOZ_NO_REMOTE=1` and `--new-instance --profile … --marionette --remote-allow-system-access -ZoteroDebugText`. It allows up to 60 seconds for startup and prints `"ready": true` only after the plugin initializes and the doctor passes. The profile chooses a free Marionette port, disables Zotero's connector HTTP server and automatic sync, and directs both the Zotero database and Codex storage into this run's `scratch/`. Authentication is empty. It does not import the user's library, settings, or login.

Each run needs a fresh directory. Several independent profiles can coexist, but only one agent may drive a given `instance.json`. Never attach this helper to the daily Zotero profile or its running Codex process. Native OS file dialogs can belong to another instance; confirm the fixture paper and window before using them. This recipe has been exercised on macOS with Zotero 10.0.5 and 10.0.9. Treat Windows and Linux control as unverified.

Teardown is `"$verify_control" cleanup --run "$verify_run"`. Run cleanup when finishing or abandoning an owned session. During combined maintenance, keep a healthy session across features, health-check and reset after failed drives, and tear down after the last drive and harness re-proof. A command sandbox may need host permission for local TCP, GUI launch, and process inspection. Request that narrowly for this helper with the isolated run path; do not fall back to the daily app.

## Doctor

```sh
"$verify_control" doctor --run "$verify_run"
```

This reads the Marionette session's PID and profile, the live Zotero data directory, plugin presence, active installed add-on version, Codex storage and working directories, and the packaged source fingerprint. All must match `instance.json`. A source change after launch requires cleanup and a new build. `connected: false` is normal before opening the sidebar and does not invalidate local controls; it also does not prove an authenticated model connection. Doctor does not send a prompt or change preferences. The source fingerprint hashes linked directories by their target paths without traversing them. Linked files are hashed by content.

## Drive

The executable helper uses the installed Zotero's Marionette protocol, with no downloaded WebDriver dependencies. It selects the real `zoteroPane.xhtml` window, uses WebDriver pointer actions for clicks, and dispatches input/change/keyboard events to the production DOM controls. Zotero's virtualized tree requires pointer down/up; a bare DOM `click()` is insufficient. A windowless Marionette session avoids Firefox's browser-window startup wait. Zotero's chrome windows still render normally.

Run the complete local permission proof once:

```sh
"$verify_control" prove --run "$verify_run"
```

It seeds two disposable journal articles through Zotero's supported Item API, then selects a visible item row and opens the Codex sidenav using pointer actions. Seeding supplies data only. The proof opens each permission choice button and clicks every option, using the same list controls as Model and reasoning. It asserts each saved value, selection checkmark, closed option list and still-open permission panel, and toggles editable network access off, reopens the panel to verify it stays off, and toggles it back on with independent preference checks. It also checks the full-access network checkbox, reopens the panel through `/approvals`, saves screenshots and independently checks persisted preferences and absence of a chat session. It sends no model turn. Network initialization is possible when the sidebar connects; this is not a network-isolation test.

On a fresh profile, the proof also asserts the starting values: Ask when needed, Automatic review, Read only, and network access enabled. Do not use the same profile for a second proof after changing these preferences.

For the PDF-reader entry, launch a separate fresh run and use `prove --run "$verify_run" --entry reader`. This imports a generated one-page PDF fixture, double-clicks its paper row, opens the reader context pane through its toolbar toggle and scopes all sidebar actions to the selected reader’s `#zotero-context-pane-inner item-details.deck-selected`. The default library proof uses `#zotero-item-pane`. Do not run both proofs in one profile: each seeds its own fixtures. The proof checks that the Codex header is visible before using its controls. If initial layout leaves the pane offscreen, it runs doctor and retries the sidenav click once. The reader proof verifies permission controls, not PDF text selection. In a combined maintenance pass, call seed/prove only once, then reuse that owned session and its fixtures for the remaining feature recipes.

For other mapped features, use these commands against the same owned instance:

```sh
"$verify_control" snapshot before-action --run "$verify_run"
"$verify_control" click '.zcs-permissions-trigger' --run "$verify_run"
"$verify_control" click '[data-permission="sandbox"] > .zcs-model-choice' --run "$verify_run"
"$verify_control" click '[data-permission="sandbox"] [data-value="workspace-write"]' --run "$verify_run"
"$verify_control" fill '.zcs-input' /approvals --run "$verify_run"
"$verify_control" key '.zcs-input' Enter --run "$verify_run"
"$verify_control" snapshot after-action --run "$verify_run"
```

`seed` creates the two articles without driving a feature. The articles use `https://example.invalid/verification/paper-a` and `https://example.invalid/verification/paper-b` for local-paper link checks. The reader fixture attaches a PDF to A. Use it once per fresh run. `dblclick SELECTOR` uses two pointer down/up pairs, as needed to open a PDF. `drag2d SELECTOR DELTA_X DELTA_Y` drags in both axes. `wheel SELECTOR DELTA_X DELTA_Y` sends native wheel deltas; `zoom SELECTOR DELTA_Y` sends Ctrl+wheel through the same browser event path used for trackpad pinch. Distances are integer CSS pixels in [-1000, 1000]. This tests the browser event path; physical trackpad input is separate. `native-key SELECTOR KEY` uses native key actions for Enter, Escape, Tab, Space, and the four Arrow keys; `key` dispatches the named key handler and cannot establish native dialog dismissal. `drag SELECTOR DELTA_Y` holds the pointer while moving vertically by the signed distance in CSS pixels; use a visible resize bar and keep the destination inside the window. `windows` lists native window URLs. `--window preferences` selects the native Zotero settings window after a user action opens it. `close-window --run "$verify_run" --window preferences` closes only that isolated settings window; run `windows` afterward to confirm it is gone. `check SELECTOR true|false` toggles a checkbox through its click event. `fill` dispatches both input and change after filling a control. `read SCRIPT_FILE` executes a JavaScript body that returns observations from the selected window. Keep those scripts read-only. The bundled proof's preference flush is evidence collection, not a substitute for changing a control.

Use `open-settings --run "$verify_run"` from the main window to invoke Zotero's Settings menu command. Confirm the preferences window with `windows`, then run `click 'richlistitem[value="zotero-codex-settings"]' --window preferences --run "$verify_run"`. Capture both windows separately. The Codex section header has no settings button.

For a cold startup check, finish or interrupt pending turns and close preferences first. Run `restart --run "$verify_run"` and then `doctor --run "$verify_run"`. Restart checks the original profile, flushes preferences, terminates the owned process tree and starts a new process with the same profile, installed XPI, runtime and fixture data. It does not test graceful application quit. Use distinct capture labels across restarts. Reopen the fixture without repeating seed or prove. Reserve cleanup for final teardown.

`focus` requests focus for the owned isolated window. Use it before visual PDF checks, then inspect the pixels: a background reader or embedded widget can remain blank in a Marionette window screenshot even when its DOM and state are populated. Focus and a truthy capture condition do not establish successful painting. Re-check doctor and reset the affected view before retrying; report unresolved blank captures as a visual-verification limitation. UI commands accept `--capture LABEL` to save their immediate result. For a transient async result, add `--capture-when SCRIPT_FILE`: the helper polls that read-only observation for up to ten seconds, records its first truthy result and captures the window immediately. Keep the condition specific to the expected visible state; do not change application state in the observation.

Before using selectors, inspect the current DOM snapshot. Classes and `data-zcs-l10n-id` handles survive all three plugin language choices; native `data-l10n-id` is absent when the plugin uses an explicit language. Translated button text may change. Scope selectors to the active item-details pane if library and PDF views coexist. The helper rejects hidden or disabled targets. It does not drive a native file picker, select PDF text, or synthesize clipboard images. Use available native app control for those actions and pair its screenshots/action record with this helper's resulting DOM snapshot. Report such entry points as untested if native control is unavailable.

`click` and `dblclick` choose a visible client rectangle whose center actually hits the target or its descendant, then send native pointer actions. This covers multiline inline links whose bounding-box center falls in blank space. The chosen rectangle is recorded as `pointer-target`; an obscured target fails explicitly instead of reporting a successful empty click. `focus` only focuses the window; follow it with `snapshot LABEL` to capture pixels.

Use `hover SELECTOR --run "$verify_run"` to move the native pointer without pressing a button. To capture the result, add `--capture LABEL`; a read-only condition can check `:hover` and the computed visibility of hover controls. Hover a different visible control to check that the original state clears.

Pointer presses last 100 ms. On macOS, a zero-duration down/up pair can deliver trusted mouse events without a `click`, leaving controls unchanged. Keep this pause for both ordinary controls and the reader context-pane toggle, and assert the resulting visible state after an action.

The `>>>` traversal records each embedding element's coordinates explicitly. Zotero's XUL `browser` content window can have a null `frameElement`; walking that property would omit the reader toolbar's offset and click the tab strip instead.

Feature recipe selectors are relative to the active pane. Prefix sidebar selectors with `#zotero-item-pane ` for the library or `#zotero-context-pane-inner item-details.deck-selected ` for the selected reader, including slash commands and popover choices. Reader tabs retain separate sidebars; the context-pane prefix alone can select an older reader even when it has positive geometry. Match the selected reader’s attachment ID before inspecting its view, and resolve that reader’s `.reader` browser before using `>>>`. The image preview dialog is appended to the window document, outside both panes: address `.zcs-image-dialog` and its close button without a pane prefix. Zotero also keeps an invisible pinned-tab copy: use the observed `.tabs-wrapper .tab[data-id="zotero-pane"]` for the visible library tab, rather than the first global `.tab` match.

For PDF reference cleanup, use the read-only [settled-state condition](scripts/pdf-reference-settled.js) with `--capture-when` on a repeated reference click. It waits for both temporary position highlighting and Find paint to clear, and returns the physical page and annotation count. Inspect the screenshot and compare annotations to the baseline; a successful condition alone does not prove the right object is visible.

Real reply, history, and image-generation tests need a login in the scratch Codex directory. Configure it through Zotero Settings → Codex's one-time login import, or sign in with the CLI configured for that directory. Keep credentials out of evidence. Preserve the isolated storage and working directory when changing other settings. The permission smoke needs no login; passing it says nothing about remote model availability, tool approvals, or generated images.

## Evidence

Evidence lives in `output/verification/<run>/` outside `scratch/`. The helper writes:

- `instance.json` and `doctor.json` identify the PID, build/version, package/source hashes, and isolated paths.
- `check.log`, `build.log`, and `zotero.log` record package validation and native startup.
- `actions.jsonl` records each attempted control action, its result, observations, and snapshots.
- `<label>.dom.json` records visible controls, roles, labels, values and dialog state. This is a DOM/ARIA attribute inventory, not a complete accessibility-tree dump.
- `<label>.png` captures the native Zotero chrome window. Inspect the pixels as well as assertions.
- `fixtures.json` identifies the seeded papers. `permissions-proof.json` records the feature, both tested entries, preference persistence and absence of a chat session.
- `cleanup.json` records removed scratch state and the surviving evidence files.

Capture the action and resulting state. A final screenshot alone is insufficient. For writes, verify the stored result independently through a file, read-only query, or a reopened user view. A real chat proof needs the rendered user message, response, stored session and reopening behavior. Never replace the client with the preview's simulator, call sidebar setters, or fabricate transcript entries to prove user behavior. The baseline smoke uses the real plugin and CLI boundary without a mocked server.

For dry-run or test-mode paths, observe files, sessions, network activity or external objects to establish what the mode actually skips. This helper's default empty login does not guarantee zero network traffic. Record exact failures and skipped entry points; do not count another entry point as their proof.

Repository unit tests are separate evidence. Run `npm test` and record its exit status when the change affects covered behavior. A native proof does not erase failing unit tests, and passing unit tests do not prove native behavior.

## Cleanup

```sh
"$verify_control" cleanup --run "$verify_run"
test ! -e "$verify_run/scratch"
test -s "$verify_run/permissions-proof.json"
test -s "$verify_run/permissions-slash-entry.png"
test -s "$verify_run/actions.jsonl"
```

Cleanup verifies that the recorded PID's command still names this profile, stops that PID and its captured descendants, and moves the owned test `scratch/` directory to the macOS Trash. If ownership cannot be established, a process does not exit, or Trash is unavailable, it preserves scratch state and reports failure. Trashed scratch data remains private. Repeated cleanup is safe. Proof files survive. On a failed run, retain the logs and any failure captures.

`prove` captures a failure snapshot and attempts cleanup automatically when it fails. Check the reported cleanup result before starting another iteration; other manually driven commands still need explicit cleanup.

## Helpers

All invocations above use [scripts/control.mjs](scripts/control.mjs), which is executable and uses only Node built-ins. Its commands are `launch`, `restart`, `open-settings`, `doctor`, `windows`, `focus`, `seed`, `prove`, `click`, `hover`, `dblclick`, `drag`, `drag2d`, `wheel`, `zoom`, `fill`, `key`, `native-key`, `select`, `check`, `snapshot`, `read`, `close-window`, and `cleanup`; each accepts `--run DIRECTORY`. UI commands also accept `--window preferences`. `seed` and `prove` accept `--entry library|reader`.

After application changes, use `/maintain-verification-skill` to update the feature map and rerun the affected native paths.
