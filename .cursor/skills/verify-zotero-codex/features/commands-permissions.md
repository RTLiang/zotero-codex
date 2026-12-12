# Commands and permissions

Users open permission or model controls from the composer footer or local slash commands. Permission changes persist and apply to the next reply. Opening a local command should not create a chat.

## Sub-features

- `permission-button` opens and closes the bottom permission dialog.
- `permission-command` opens that dialog through `/approvals` and consumes the command without sending a turn.
- `permission-save` uses the same button/list control as Model and reasoning for approval policy, reviewer and file access. Choices persist and leave the permission panel open. Network access uses a checkbox.
- `command-menu` filters commands/skills and supports ArrowUp, ArrowDown, Enter, Tab and Escape. Arrow keys move the active option within the existing list. After a skill lookup fails, another user action can retry it.
- `model-choice` selects an account-supported model, reasoning effort and speed for the current chat through the bottom button or `/model`, leaving settings-page defaults intact. New chats start with those defaults. Fast is available only when the selected model advertises the `priority` service tier.

## How to get to it (user POV)

- Select a library paper or open its PDF, then click the Codex sidenav.
- Click the footer's file access button, or type `/approvals` and press Enter.
- Type `/` to browse commands, or `/skills` to browse available skills.
- Click the model footer button, or type `/model` and press Enter.

## Driving it with control.mjs

All selector examples below are shorthand: prefix them with `#zotero-item-pane ` for library controls or `#zotero-context-pane-inner item-details.deck-selected ` for reader controls. Both panes can retain matching elements, so an unscoped selector can select an inactive control.

Preconditions:

- Launch and doctor pass. The local permission proof needs no model login.
- In a fresh profile, the first permission panel should show `on-request`, `auto_review`, `read-only`, and network access checked. Capture this before changing any option. Existing saved choices may differ.
- `prove` supplies two fixture papers, selects paper A and opens Codex. For manual coverage, use `seed` once and click its title-bearing `[role="treeitem"]` row from the DOM snapshot.
- Model/skill catalog checks require the actual CLI and applicable account/skills, not preview fixtures.

- Complete the initial permission feature proof with `"$verify_control" prove --run "$verify_run"`. Expect button and `/approvals` screenshots, persisted `workspace-write`, an empty composer and no messages/session.
- Repeat in a fresh run with `prove --run "$verify_run" --entry reader` to cover the PDF-reader sidebar. Manual reader selectors must start with `#zotero-context-pane-inner item-details.deck-selected `; library selectors start with `#zotero-item-pane `. Zotero keeps the inactive pane's controls in the DOM.
- Open manually with `"$verify_control" click '.zcs-permissions-trigger' --run "$verify_run"`. The `.zcs-permissions-card` becomes visible and the trigger has `aria-expanded="true"`.
- Choose access with `"$verify_control" click '[data-permission="sandbox"] > .zcs-model-choice' --run "$verify_run"`, then `click '[data-permission="sandbox"] [data-value="workspace-write"]'` with the same `--run`. Policy uses `data-permission="approvalPolicy"` with `untrusted`, `on-request` or `never`; reviewer uses `data-permission="approvalsReviewer"` with `user` or `auto_review`. Capture the visible list before choosing and verify the stored preference, selected checkmark, collapsed list and still-open panel after choosing. While network access is editable, click its checkbox off and verify the saved false value; reopen to confirm persistence, then restore true. The generated proof covers both transitions. Reopen the dialog to prove persistence.
- Cover the composer entry with `fill '.zcs-input' /approvals`, then `key '.zcs-input' Enter` or Tab, each with `--run "$verify_run"`. Expect the same dialog and no sent user message.
- Cover menu navigation with `fill '.zcs-input' /`, `key '.zcs-input' ArrowDown`, ArrowUp wraparound, and `key '.zcs-input' Escape`. Check that Tab executes a highlighted local command and inserts a selected real CLI skill token without sending it. Capture `.zcs-command-menu` visibility and its option/active-descendant state before and after.
- For keyboard focus, open permissions and model controls, use `native-key` to navigate choices, then Escape twice: the first Escape closes only the choice list and the next closes the panel and returns focus to its footer trigger. Escape from the + menu returns focus to +. Pointer dismissal must preserve the clicked destination. Inspect each choice's `aria-labelledby` references for both its field label and current value, and the model trigger's `aria-describedby` for its visible model, effort and Fast state. Repeat after changing language. The plugin follows `Services.appinfo.accessibilityEnabled` and `a11y-init-or-shutdown` without starting accessibility itself: additional settings-field focus outlines appear only while host AX is enabled. The chat composer keeps its original single outer frame even when the host AX service is active: focus and type in it, and check that its textarea has no added outline, border or shadow. A running AX service can also come from automation and is not proof of a user-selected accessibility mode. Check host state and `.zcs-ax` together; DOM attributes alone do not prove VoiceOver speech.
- With the slash menu open, run `"$verify_control" read .cursor/skills/verify-zotero-codex/scripts/command-menu-layout.js --run "$verify_run"`. It rejects collapsed descriptions, text outside its row, overlapping rows, horizontal overflow and a menu clipped above the chat header. Include long skill names discovered by the real CLI in the scratch workspace, and capture the menu screenshot. Shrink the chat with its resize handle and repeat the check. Zotero's default button height and margins do not apply in the browser preview.
- Open model controls with `click '.zcs-model-trigger'`, or `fill '.zcs-input' /model` then `key '.zcs-input' Enter`. The `.zcs-model-popover` appears. Click `[data-zcs-l10n-id="zotero-codex-model-choice"]` and choose an actually listed `[role="option"]`; repeat with `[data-zcs-l10n-id="zotero-codex-effort-choice"]`. For a model with Fast, click `[data-zcs-l10n-id="zotero-codex-speed-choice"]`, then `[data-value="priority"]`; confirm the footer shows Fast and reopen the choice to verify the checkmark. Independently compare the saved `model`, `reasoningEffort` and `serviceTier` defaults before and after footer changes: all must remain unchanged. Refresh the catalog and verify the current selections remain; start a new chat and verify its footer uses the saved defaults. Choose `[data-value="default"]` and verify the next turn uses standard speed. Capture the selected options and footer text. Use the current snapshot to scope each option uniquely.
- Capture `snapshot commands-after --run "$verify_run"`. Record which entry points were exercised, including library versus PDF when the changed behavior affects both.

- When several PDF tabs are open, run the layout script in each selected reader with its slash menu open. It must inspect that reader’s menu rather than a retained menu from an older tab.

## Gotchas

- `never` denies operations that require approval. It does not grant access. Full access forces network access and disables its checkbox.
- Changing controls during a reply affects the next reply. A local control proof does not verify a real command/file/permission approval request.
- Model buttons can be disabled when no model catalog loaded. Record that precondition instead of fabricating a catalog.
- Fast is a per-turn service tier override. A footer click proves the current selection and unchanged defaults, while an authenticated turn is needed to verify that the app server accepts it.
- Permission list keys and option values are stable `data-permission` and `data-value` selectors. Verify mouse selection through `click`; assigning a select value cannot prove this entry point.
- Slash text can be consumed by the highlighted menu row on Enter. Capture the menu selection and resulting dialog.
