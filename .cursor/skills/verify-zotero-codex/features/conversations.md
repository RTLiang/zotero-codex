# Conversations

Users create, search, resume and manage chats while replies stream. Chats can continue in the background, and earlier-message edits preserve later history through a branch.

## Sub-features

- `new-chat` opens a blank composer and creates a stored chat only on the first message.
- `send-stop` streams a response and interrupts an active reply.
- `reading-position` positions the new user message at the transcript's top and preserves the current reading position when the completed turn reloads from storage.
- `chat-height` exposes top and bottom resize bars. Dragging the top upward increases the height while scrolling the surrounding pane to keep the bottom stable; dragging the bottom downward increases it. Both bars support arrow keys and show the same saved height across sidebar views.
- `session-contention` waits briefly when another Codex process owns the chat. Persistent contention reports a busy error and keeps text/image drafts; release during the wait permits one send. Duplicate local send starts are rejected.
- `picker` searches recent chats, filters to a paper, and loads further rows on scroll.
- `cold-start` starts the CLI while the native sidebar renders, resolves local context alongside the handshake, and restores the current paper's bound chat alongside model discovery. Completion checks the newest turn and its predecessor before reusing earlier turns. A mismatch triggers a complete reload. A transient read failure preserves the paper binding. A closed picker skips catalog refresh on completion. Opening the picker refreshes recent history; without a paper key, initialization can refresh it too. The picker requests up to 500 entries, scoped to the paper directory when available and the paper filter is enabled.
- `paper-drafts` preserves unsent text and image attachments independently while switching between library papers.
- `background` keeps a reply running while users switch chats and restores its Stop button.
- `reply-time` shows each completed reply’s own saved completion time in its hover actions. Streaming replies and replies without a stored completion time omit it.
- `history-edit` copies messages, edits the latest turn, or branches an earlier turn.
- `manage` archives/deletes a chat and clears its paper bindings after success.
- `title` begins with the paper title for the current item, then may generate a paper-related name. The native Codex section summary follows the active chat title; blank chats use the localized New chat label.

## How to get to it (user POV)

- Open Codex for a library paper or a PDF.
- Start through the header +, New chat in the chat picker, or `/new`.
- For paper-scoped drafts, open Codex on fixture paper A, enter disposable text and attach a fixture image, select paper B and confirm its composer is independent, then return to A and verify both text and image are restored. Enter a B draft and repeat in the other direction. Capture each switch and inspect the resulting composer state.
- Send through the arrow button or Enter; Shift+Enter adds a line. Stop uses the same button while running.
- Click the chat title to open the picker, search, toggle Only chats for this paper, and select a row. Use Refresh chats in the picker toolbar to reload the current chat.
- Hover a completed reply for its completion time and Copy. Hover your own message for Copy and Edit. Right-click a chat row or the current title to archive/delete.
- Drag the bar above the chat upward to make it taller, or use either bar with the arrow keys.

## Driving it with control.mjs and native app control

Preconditions:

- Doctor passes and a fixture paper is open. The scratch Codex storage has an authenticated account for reply/history paths. Never use the daily shared storage to manufacture test history.
- Preserve the isolated working directory when configuring login. Use disposable prompts and chats only.

- Cover header entry with `click '[data-zcs-l10n-id="zotero-codex-new-chat-button"]'`, picker entry with `click '.zcs-thread-trigger'` then `click '.zcs-new-thread-row'`, and command entry with `fill '.zcs-input' /new` then `key '.zcs-input' Enter`. Add `--run "$verify_run"` to each. Capture each blank composer and confirm no new session appeared until sending.
- For cold startup, capture the initial blank composer, send a disposable message and match the stored thread ID to the session file. With isolated storage, inspect the storage-scoped `paperThreads` preference and keep the encoded directory private. Run `restart --run "$verify_run"` followed by doctor. Reopen that paper's sidebar, wait for history to load and confirm the saved conversation and enabled composer return. Open the picker and confirm history loads, then switch to a second fixture paper and back. Check library and reader entry points. A fresh profile without a stored chat proves only the blank startup path; do not claim saved-history restoration from it.
- Send `fill '.zcs-input' 'Reply with exactly JUNIPER. Do not use tools.'` then `click '.zcs-send-button'`. Repeat the send entry through `key '.zcs-input' Enter` in a new disposable chat. Capture a user message, streaming activity and final `.zcs-assistant .zcs-message-content`. Read the new session file under scratch runtime and reopen the chat through the picker.
- For reply timestamps, send two disposable messages in the same authenticated chat and wait for both replies to finish. Use distinct reply text and finish them in different minutes so the visible labels can be distinguished. Hover each reply body in turn with `hover "PANE article:nth-child(1 of .zcs-assistant:has(time.zcs-response-time)) .zcs-message-content" --run "$verify_run" --capture first-reply-time`, replacing `PANE` with the active pane prefix and using `2` for the second reply. Compare each `time.dateTime` with the matching stored turn completion time, and inspect the screenshot to confirm only the hovered reply shows its label. Hover the composer and confirm both labels hide. Reopen the chat from the picker and compare the timestamps again.
- For reading position, use a synthetic reply long enough to overflow the transcript. Capture the new user message at the top, then scroll the real transcript while the reply is running. Record its `scrollTop` and visible message before completion and after the stored-turn reload; it should retain the chosen position. A reopened chat may scroll differently, so reopening alone does not prove completion-time preservation. Inspect the native section summary and picker title after automatic naming, chat switching and New chat; repeat blank-chat fallback in each interface language without translating an existing chat's name.
- For chat height, use real pointer drags on `.zcs-resize-handle-top` and `.zcs-resize-handle-bottom` in both library and reader entries. Assert upward top dragging increases the rendered height and downward dragging decreases it, while the bottom bar retains its opposite direction. Inspect screenshots for the bar, header and composer. Read the saved `sidebarHeight` preference independently, compare both bars' `aria-valuenow`, switch papers and reopen to verify persistence. Exercise each bar's arrow keys and check height limits without calling resize methods or changing CSS directly.
- For external-session contention, reconnect before reopening a stored synthetic chat, then have a separate real app-server resume and hold that same scratch chat. Send a synthetic text/image draft while ownership remains held for more than ten seconds. Expect bounded 500 ms retries, a localized busy error, intact draft/images and no new persisted user turn. Retry through Enter and release the external owner during the wait; expect exactly one submitted turn and restoration through the picker. Stop the owned external process after the check. A reader API that never acquires writer ownership cannot establish this path.
- For interruption/background coverage, use a prompt that produces enough text to observe an active reply. While `.zcs-send-stop` is visible, switch through the picker or start a new chat. Return to the running row and confirm Stop is restored. Click `.zcs-send-button` to interrupt. Capture terminal state and the stored turn. Native notification delivery/click needs native app control and a genuinely background completion.
- Open `click '.zcs-thread-trigger'`, then `fill '.zcs-thread-search' JUNIPER`. Capture matching and empty search states. Toggle `.zcs-paper-only-filter input`. Incremental list display requires at least 41 matching disposable sessions: confirm the first 40 rows, scroll the real list with native control and observe row 41. This expands the locally loaded list; it is not another backend page fetch. A short list cannot prove this branch.
- Message buttons use `[data-zcs-l10n-id="zotero-codex-copy-message"]` and `[data-zcs-l10n-id="zotero-codex-edit-message"]`. Scope to the target `.zcs-user` message before clicking. Use the composer to resend, reopen history, and confirm the latest-turn update. Repeat on an earlier user turn and verify the original chat remains available. Do not call edit/fork methods directly.
- Use native context-click on a disposable picker row or title. A picker row also supports `key '<pane-prefix> .zcs-thread-row' ContextMenu`; capture that menu before choosing an operation. Select Archive in `.zcs-thread-context-menu` and inspect the stored chat/binding state; archive runs without a confirmation dialog. On a separate disposable chat, select Delete, capture cancellation in Zotero's confirmation dialog, then confirm deletion and inspect the stored state. Never target the user's real chats.
- Press Escape from a picker row's context menu: only that menu closes and focus returns to its row. A second Escape closes the picker and returns focus to the chat-title trigger.

- With a completed fixture reply open, open `.zcs-thread-trigger` and click `[data-zcs-l10n-id="zotero-codex-refresh-chats-button"]` in the picker. Confirm the picker closes and the current chat returns with the same reply. Reopen the picker and confirm the same chat is selected.

## Gotchas

- Blank new-chat UI is not a stored chat. A streaming activity line is not a completed answer.
- Paper-switch drafts are held in memory. Confirm each paper's text and image return after A→B→A; the blank composer on B is expected until a B draft is entered.
- Automatic title generation can create an extra model request. Record the final name after completion, and preserve a manual name if that path is under test.
- Background reply, OS notification delivery and notification-click navigation are separate claims.
- Contention retries apply only to the active-writer resume error, for about ten seconds. A reader that retains ownership longer still blocks sending; the plugin cannot force another session to release it. Other resume errors fail immediately.
- Picker search depends on the loaded chat title, preview, or working directory, not necessarily the literal prompt. Use the displayed title when the prompt term is absent.
- Archive and delete differ: only deletion asks for confirmation. Verify the selected operation and deletion cancellation; screenshots of a disappearing row alone do not establish backend success.
