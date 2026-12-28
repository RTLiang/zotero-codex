const test = require("node:test");
const assert = require("node:assert/strict");

global.ZoteroCodexModules = {
  InteractiveUI: require("../content/interactive-ui.js"), Protocol: require("../content/protocol.js"), CodexClient: { getHomeDirectory: () => "/tmp", clientError: id => new Error(id) }, Markdown: require("../content/markdown.js"),
};
require("../content/localization.js");
require("../content/sidebar.js");
const { SidebarManager, SidebarView } = global.ZoteroCodexModules.Sidebar;

function element() {
  return {
    value: "", disabled: false, hidden: false,
    setAttribute() {}, removeAttribute() {}, focus() {}, classList: { add() {}, remove() {} },
  };
}

function session() {
  const preferences = new Map();
  const listeners = new Set();
  const calls = [];
  const notifications = [];
  const client = {
    subscribe: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    emit: (method, params) => {
      for (const listener of listeners) listener({ type: "notification", method, params });
    },
    readThread: async (id) => ({ id, name: `Chat ${id}`, turns: [] }),
    startTurn: async ({ threadID }) => {
      calls.push(["start", threadID]);
      client.emit("turn/started", { threadId: threadID, turn: { id: `turn-${threadID}` } });
      return { id: `turn-${threadID}` };
    },
    interruptTurn: async (threadID, turnID) => calls.push(["stop", threadID, turnID]),
  };
  const manager = new SidebarManager({
    client, getPreference: (key) => preferences.get(key),
    setPreference: (key, value) => preferences.set(key, value),
    log: (_message, error) => { if (error) throw error; },
  });
  manager.notifyTurnFailed = async (run) => notifications.push(run.threadID);
  return { manager, client, calls, notifications };
}

function viewFor(manager, id = "A") {
  const elements = Object.fromEntries([
    "input", "sendButton", "newThreadButton", "threadButton", "contextAddButton",
    "imageOption", "generateImageOption", "imageInput", "modelTrigger",
    "modelChoice", "effortChoice", "modelNextTurnHint", "transcript",
  ].map((name) => [name, element()]));
  const view = {
    draftPinnedSelections: SidebarView.prototype.draftPinnedSelections,
    manager, client: manager.client, elements, threadID: id, thread: { id, name: `Chat ${id}` },
    context: { itemID: 1, attachmentID: 2, title: "Test document" }, contextEpoch: 1,
    loadSerial: 0, threadRefreshSerial: 0, models: [], images: [], pendingRequests: new Map(),
    threads: [], selectedEffort: "low", running: false, activeTurnID: "", destroyed: false,
    creatingTask: false, contextTransitioning: false,
    doc: { hidden: false, hasFocus: () => true }, body: { getClientRects: () => [{}] },
    setRunning: SidebarView.prototype.setRunning,
    updateComposerState: SidebarView.prototype.updateComposerState,
    isThreadVisible: SidebarView.prototype.isThreadVisible,
    isCurrentContext: SidebarView.prototype.isCurrentContext,
    selectThread: SidebarView.prototype.selectThread,
    setStatus() {}, updateThreadHeader() {}, renderRequests() {}, renderThreadPicker() {}, closePopovers() {},
    clearResponseScrollSpace() {}, renderContextAttachment() {}, renderSelections() {}, cancelEdit() {},
    hidePendingResponse() {}, showPendingResponse() {}, renderEmpty() {},
    applyModelSelection() {}, renderTranscript(entries) { this.entries = entries; },
    connectionLabel: () => "", resizeComposer() {}, appendOptimisticUser() {},
    renderStreamingDelta(text) { this.delta = (this.delta || "") + text; },
    refreshThreads: async () => {}, showError(error) { throw error; },
  };
  manager.views.set(view, view);
  view.unsubscribe = manager.client.subscribe((event) => SidebarView.prototype._handleClientEvent.call(view, event));
  return view;
}

test("a standalone imagegen command enables send and reaches the client", async () => {
  const { manager, client } = session();
  const view = viewFor(manager);
  view.updateComposerState();
  assert.equal(view.elements.sendButton.disabled, true);
  view.elements.input.value = "$imagegen ";
  view.updateComposerState();
  assert.equal(view.elements.sendButton.disabled, false);
  let submitted;
  client.startTurn = async (request) => { submitted = request; return { id: "image-turn" }; };
  await SidebarView.prototype.send.call(view);
  assert.equal(submitted.text, "$imagegen");
});

test("keeps chat switching available while a reply is running", () => {
  const { manager } = session();
  const view = viewFor(manager);
  view.setRunning(true);
  assert.equal(view.elements.threadButton.disabled, false);
  assert.equal(view.elements.newThreadButton.disabled, false);
  assert.equal(view.elements.sendButton.textContent, "■");
});

test("a silent background completion preserves the draft while another window has focus", async () => {
  const { manager, client, notifications } = session();
  const view = viewFor(manager);
  view.elements.input.value = "Keep my next question";
  manager.trackTurn("A", { turnID: "turn-A" });
  view.doc.hasFocus = () => false;
  assert.equal(view.running, true);
  client.emit("turn/completed", { threadId: "A", turn: { id: "turn-A", status: "completed" } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(view.elements.input.value, "Keep my next question");
  assert.deepEqual(notifications, []);
  assert.equal(view.running, false);
  assert.equal(manager.runningTurns.size, 0);
});

test("a new chat has a send button while the previous reply keeps running", () => {
  const { manager } = session();
  const view = viewFor(manager);
  manager.trackTurn("A", { turnID: "turn-A" });
  SidebarView.prototype.newTask.call({
    resetConversation: (options) => SidebarView.prototype.resetConversation.call(view, options),
  });
  assert.equal(view.threadID, "");
  assert.equal(view.running, false);
  assert.equal(view.elements.sendButton.textContent, "↑");
  assert.equal(manager.runningTurns.has("A"), true);
});

test("switches between concurrent replies silently without disturbing the foreground chat", async () => {
  const { manager, client, calls, notifications } = session();
  const view = viewFor(manager);
  view.elements.input.value = "Explain document A";
  await SidebarView.prototype.send.call(view);
  await view.selectThread("B");
  assert.equal(view.running, false);
  assert.equal(manager.runningTurns.has("A"), true);
  view.elements.input.value = "Explain document B";
  await SidebarView.prototype.send.call(view);
  assert.equal(manager.runningTurns.size, 2);
  await view.selectThread("A");
  assert.equal(view.running, true);
  assert.equal(view.activeTurnID, "turn-A");
  await SidebarView.prototype.stop.call(view);
  assert.deepEqual(calls.at(-1), ["stop", "A", "turn-A"]);
  client.emit("item/agentMessage/delta", { threadId: "B", delta: "Background text" });
  assert.equal(view.delta, undefined);
  const completed = { threadId: "B", turn: { id: "turn-B", status: "completed" } };
  client.emit("turn/completed", completed);
  client.emit("turn/completed", completed);
  assert.deepEqual(notifications, []);
  assert.equal(view.threadID, "A");
  assert.equal(view.running, true);
  assert.equal(view.activeTurnID, "turn-A");
  assert.equal(manager.runningTurns.size, 1);
});

test("retains background turns after the originating view is closed and names each new chat", () => {
  const { manager, client, notifications } = session();
  const titles = [];
  manager.autoNameThread = async (request) => titles.push(request.threadID);
  const view = viewFor(manager);
  manager.trackTurn("A", { turnID: "a", titleRequest: { threadID: "A" } });
  manager.trackTurn("B", { turnID: "b", titleRequest: { threadID: "B" } });
  view.unsubscribe();
  manager.views.delete(view);
  client.emit("turn/completed", { threadId: "A", turn: { id: "a", status: "completed" } });
  client.emit("turn/completed", { threadId: "B", turn: { id: "b", status: "completed" } });
  assert.deepEqual(notifications, []);
  assert.deepEqual(titles, ["A", "B"]);
});

test("only failed background turns alert, once per turn", () => {
  const { manager, client, notifications } = session();
  const view = viewFor(manager);
  view.unsubscribe();
  for (const id of ["A", "B"]) {
    manager.trackTurn(id, { turnID: id });
    const event = { threadId: id, turn: { id, status: "failed" } };
    client.emit("turn/completed", event);
    client.emit("turn/completed", event);
  }
  assert.deepEqual(notifications, ["B"]);
});

test("does not announce foreground or interrupted replies and ignores stale completions", () => {
  const { manager, client, notifications } = session();
  const view = viewFor(manager);
  view.unsubscribe();
  manager.trackTurn("A", { turnID: "a" });
  client.emit("turn/completed", { threadId: "A", turn: { id: "older", status: "completed" } });
  assert.equal(manager.runningTurns.has("A"), true);
  client.emit("turn/completed", { threadId: "A", turn: { id: "a", status: "completed" } });
  manager.trackTurn("B", { turnID: "b" });
  client.emit("turn/completed", { threadId: "B", turn: { id: "b", status: "interrupted" } });
  assert.deepEqual(notifications, []);
  assert.equal(manager.runningTurns.size, 0);
});

test("a late turn-start response cannot change the newly selected chat", async () => {
  const { manager, client } = session();
  const view = viewFor(manager);
  let resolveStart;
  client.startTurn = () => new Promise((resolve) => { resolveStart = resolve; });
  view.elements.input.value = "Explain A";
  const sending = SidebarView.prototype.send.call(view);
  while (!resolveStart) await new Promise(resolve => setImmediate(resolve));
  await view.selectThread("B");
  resolveStart({ id: "turn-A" });
  await sending;
  assert.equal(view.threadID, "B");
  assert.equal(view.activeTurnID, "");
  assert.equal(view.running, false);
  assert.equal(manager.runningTurns.get("A").turnID, "turn-A");
});

test("writer contention restores the draft and images after refreshing rejected history", async () => {
  const { manager, client } = session();
  manager.notifyTurnFailed = async () => {};
  const view = viewFor(manager);
  const error = Object.assign(new Error("Chat in use"), { l10nID: "zotero-codex-error-thread-busy" });
  client.startTurn = async () => { throw error; };
  const errors = [];
  view.showError = error => errors.push(error);
  view.cancelEdit = ({ clearInput }) => { if (clearInput) view.elements.input.value = ""; };
  const image = { name: "fixture.png", dataURL: "data:image/png;base64,AA==" };
  view.elements.input.value = "Explain the sample";
  view.images = [image];
  await SidebarView.prototype.send.call(view);
  assert.equal(view.elements.input.value, "Explain the sample");
  assert.deepEqual(view.images, [image]);
  assert.deepEqual(errors, [error]);
  assert.equal(manager.runningTurns.size, 0);
  assert.equal(view.running, false);
});

test("does not revive a completed turn from a stale history response", async () => {
  const { manager, client } = session();
  const view = viewFor(manager);
  manager.completedTurnIDs.add("turn-B");
  client.readThread = async () => ({ id: "B", turns: [{ id: "turn-B", status: "inProgress" }] });
  await view.selectThread("B");
  assert.equal(view.running, false);
  assert.equal(manager.runningTurns.size, 0);
});

test("native failure notification uses the chat title and opens the corresponding chat on click", async () => {
  const { manager } = session();
  const previous = { Cc: global.Cc, Ci: global.Ci };
  let args;
  let opened;
  const run = { threadID: "A", label: "示例文档：步骤说明", context: {} };
  manager.openTurnNotification = async (value) => { opened = value; };
  try {
    global.Ci = { nsIAlertsService: {} };
    global.Cc = { "@mozilla.org/alerts-service;1": {
      getService: () => ({ showAlertNotification: (...value) => { args = value; } }),
    } };
    await SidebarManager.prototype.notifyTurnFailed.call(manager, run);
    assert.equal(args[1], "Codex reply failed");
    assert.equal(args[2], "示例文档：步骤说明");
    assert.equal(args[3], true);
    args[5].observe(null, "alertclickcallback");
    assert.equal(opened, run);
  }
  finally { Object.assign(global, previous); }
});


test("completed interactive tools appear before turn completion and only once", () => {
  const { manager, client } = session();
  const view = viewFor(manager);
  manager.trackTurn("A", { turnID: "turn-A" });
  const entries = [];
  view.elements.transcript.querySelector = selector => entries.some(entry => selector.includes(entry.id));
  view.appendEntry = entry => entries.push(entry);
  view.scrollTranscript = () => {};
  const item = { type: "dynamicToolCall", tool: "render_interactive_ui", id: "ui-one",
    status: "completed", success: true, arguments: { title: "Demo", html: "<button>Run</button>" } };
  client.emit("item/completed", { threadId: "A", turnId: "turn-A", item });
  assert.equal(entries.length, 1);
  assert.deepEqual(entries[0], { role: "interactiveUI", id: "ui-one", document: item.arguments });
  assert.equal(view.running, true);
  client.emit("item/completed", { threadId: "A", turnId: "turn-A", item });
  client.emit("item/completed", { threadId: "B", turnId: "turn-B", item: {...item, id: "background"} });
  client.emit("item/completed", { threadId: "A", turnId: "old-turn", item: {...item, id: "stale"} });
  client.emit("item/completed", { threadId: "A", turnId: "turn-A", item: {...item, id: "failed", success: false} });
  assert.equal(entries.length, 1);
});

test("starting an interactive tool shows a visible generation status", () => {
  const { manager, client } = session();
  const view = viewFor(manager);
  let phase;
  view.showPendingResponse = value => { phase = value; };
  client.emit("item/started", { threadId: "A", item: { type: "dynamicToolCall", tool: "render_interactive_ui" } });
  assert.equal(phase, "interactive");
});

test("another sidebar restores the bound chat while its paper is preparing", async () => {
  const { manager } = session();
  const owner = viewFor(manager);
  owner.context.libraryID = 1;
  manager.setPaperThread(owner.context, "A");
  const preparation = manager.beginPreparation(owner);
  const other = viewFor(manager, "");
  other.context = owner.context;
  let phase;
  other.showPendingResponse = value => { phase = value; };
  other.resetConversation = () => assert.fail("preparation must not remove a valid chat binding");
  await SidebarView.prototype.activatePaperConversation.call(other, other.contextEpoch);
  assert.equal(manager.getPaperThread(owner.context), "A");
  assert.equal(other.threadID, "A");
  assert.equal(phase, "preparing");
  assert.equal(other.elements.input.disabled, true);
  manager.finishPreparation(preparation);
});

test("quiet refresh and message editing preserve the preparing sender's draft", async () => {
  const { manager } = session();
  const owner = viewFor(manager);
  owner.elements.input.value = "Keep this sample question";
  owner.cancelEdit = () => { owner.elements.input.value = ""; };
  const preparation = manager.beginPreparation(owner);
  assert.equal(await owner.selectThread("A", { quiet: true }), true);
  SidebarView.prototype.beginEdit.call(owner, { turnID: "older-turn", text: "Older sample question" });
  assert.equal(owner.elements.input.value, "Keep this sample question");
  assert.equal(owner.editingMessage, undefined);
  manager.finishPreparation(preparation);
});

test("renderStreamingDelta coalesces rapid deltas per animation frame and flushes on completion", () => {
  const { manager } = session();
  const frames = [];
  let canceled = 0;
  let contentRenders = 0;
  function makeNode(tag) {
    return {
      tag,
      className: "",
      dataset: {},
      style: {},
      childNodes: [],
      parentNode: null,
      textContent: "",
      append(...items) {
        contentRenders++;
        for (const item of items) {
          if (item.tag === "#fragment") {
            const moved = item.childNodes.slice();
            item.childNodes.length = 0;
            for (const child of moved) { child.parentNode = this; this.childNodes.push(child); }
          }
          else { item.parentNode = this; this.childNodes.push(item); }
        }
      },
      replaceChildren() {
        for (const child of this.childNodes) child.parentNode = null;
        this.childNodes.length = 0;
      },
      remove() {
        if (!this.parentNode) return;
        const index = this.parentNode.childNodes.indexOf(this);
        if (index >= 0) this.parentNode.childNodes.splice(index, 1);
        this.parentNode = null;
      },
      get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; },
      querySelector(selector) { return selector === ".zcs-message-content" ? this : null; },
      setAttribute() {},
      addEventListener() {},
      classList: { add() {} },
    };
  }
  const contentNode = makeNode("div");
  const doc = {
    createElement: (tag) => makeNode(tag),
    createElementNS: (_ns, tag) => makeNode(tag),
    createTextNode: (text) => ({ tag: "#text", text, parentNode: null }),
    createDocumentFragment: () => makeNode("#fragment"),
    defaultView: {
      requestAnimationFrame(cb) { frames.push(cb); return frames.length; },
      cancelAnimationFrame() { canceled++; },
    },
  };
  const view = {
    manager,
    doc,
    context: null,
    destroyed: false,
    streamingText: "",
    streamingNode: null,
    streamingContentNode: null,
    streamingFrame: 0,
    streamingItemID: "",
    streamingPhase: "final",
    transcriptEntries: new WeakMap(),
    hidePendingResponse() {},
    appendEntry(entry) {
      contentNode.replaceChildren();
      contentNode.append(doc.createTextNode(entry.text));
      this.transcriptEntries.set(contentNode, { entry, views: [] });
      return contentNode;
    },
  };

  // First delta renders immediately; subsequent deltas within a frame coalesce into one scheduled frame.
  SidebarView.prototype.renderStreamingDelta.call(view, "Hello", "item-1");
  const afterFirst = contentRenders;
  SidebarView.prototype.renderStreamingDelta.call(view, " sample", "item-1");
  SidebarView.prototype.renderStreamingDelta.call(view, " world", "item-1");
  assert.equal(frames.length, 1);
  assert.equal(contentRenders, afterFirst);
  assert.equal(view.transcriptEntries.get(contentNode).entry.text, "Hello sample world");

  // Running the animation frame paints the coalesced text once.
  frames.shift()();
  assert.equal(contentNode.childNodes[0].childNodes[0].text, "Hello sample world");

  // Switching items flushes any pending frame synchronously before starting the next item.
  SidebarView.prototype.renderStreamingDelta.call(view, "!", "item-1");
  assert.equal(frames.length, 1);
  SidebarView.prototype.renderStreamingDelta.call(view, "Next", "item-2");
  assert.equal(canceled, 1);
  assert.equal(view.streamingItemID, "item-2");
  assert.equal(view.streamingText, "Next");
});

test("renderThreadPicker skips DOM work while the thread popover is hidden", () => {
  let replaced = 0;
  const view = {
    elements: {
      threadPopover: { hidden: true },
      threadList: { replaceChildren() { replaced++; } },
    },
  };
  SidebarView.prototype.renderThreadPicker.call(view);
  assert.equal(replaced, 0);
});

test("transient history failures preserve paper bindings during startup and refresh", async () => {
  const { client, manager } = session();
  const view = viewFor(manager, "");
  manager.setPaperThread(view.context, "A");
  client.readThread = async () => { throw new Error("Temporary timeout"); };
  client.listThreads = async () => [];
  const errors = [];
  view.showError = error => errors.push(error.message);
  await SidebarView.prototype.activatePaperConversation.call(view);
  await SidebarView.prototype.refreshThreads.call(view, { reloadCurrent: true });
  assert.deepEqual(errors, ["Temporary timeout", "Temporary timeout"]);
  assert.equal(manager.getPaperThread(view.context), "A");
  client.readThread = async id => ({ id, turns: [] });
  await SidebarView.prototype.refreshThreads.call(view);
  assert.equal(view.thread.id, "A");
});

test("completion skips hidden catalogs and preserves the existing conversation for incremental reads", async () => {
  const { client, manager } = session();
  const view = viewFor(manager);
  const prior = view.thread;
  const reads = [];
  let lists = 0;
  view.elements.threadPopover = { hidden: true };
  view.refreshThreads = async () => { lists++; };
  client.readThread = async (...args) => { reads.push(args); return prior; };
  for (const hidden of [true, false]) {
    view.elements.threadPopover.hidden = hidden;
    client.emit("turn/completed", { threadId: "A", turn: { id: "completed" } });
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(reads.pop(), ["A", prior, "completed"]);
    assert.equal(lists, hidden ? 0 : 1);
  }
});

test("pending image reads cannot cross conversations or exceed the combined limit", async () => {
  const { manager } = session();
  const view = viewFor(manager);
  const pending = [];
  view.doc.defaultView = { FileReader: class {
    addEventListener(name, callback) { this[name] = callback; }
    readAsDataURL() { this.result = "data:image/png;base64,AAAA"; pending.push(this.load); }
  } };
  const add = () => SidebarView.prototype.addImageFiles.call(view, [{ type: "image/png", size: 3 }]);
  const late = add();
  await view.selectThread("B");
  await view.selectThread("A");
  pending.shift()();
  await late;
  assert.equal(view.images.length, 0);
  view.images = Array(9).fill({});
  const errors = [];
  view.showError = error => errors.push(error.message);
  const both = [add(), add()];
  pending.forEach(done => done());
  await Promise.all(both);
  assert.equal(view.images.length, 10);
  assert.deepEqual(errors, ["zotero-codex-error-image-count"]);
});

test("one completion shares history across naming and all views without caching a later refresh", async () => {
  const { client, manager } = session();
  const first = viewFor(manager);
  viewFor(manager);
  let reads = 0;
  client.readThread = async id => { reads++; return { id, name: "Renamed sample", turns: [] }; };
  manager.trackTurn("A", { turnID: "one", titleRequest: { threadID: "A", initialName: "Sample" } });
  client.emit("turn/completed", { threadId: "A", turn: { id: "one" } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(reads, 1);
  await first.selectThread("A");
  assert.equal(reads, 2);
});

test("the selected paper filter issues just one matching history query", async () => {
  const { client, manager } = session();
  const view = viewFor(manager);
  view.context.pdfPath = "/fixtures/paper/file.pdf";
  manager.setPaperThread(view.context, "A");
  const calls = [];
  client.listThreads = async (limit, options) => { calls.push([limit, options]); return []; };
  for (const on of [true, false]) {
    manager.setPreference("paperOnlyChats", on);
    await SidebarView.prototype.refreshThreads.call(view);
  }
  assert.deepEqual(calls, [[500, { cwd: "/fixtures/paper" }], [500, {}]]);
});

test("only completed turn objects are reused, regardless of matching IDs", async () => {
  const { client, manager } = session();
  const view = viewFor(manager);
  const turns = ["completed", "inProgress"].map(status => ({ id: status, status,
    items: [{ type: "agentMessage", text: "Original" }] }));
  client.readThread = async id => ({ id, turns });
  await view.selectThread("A");
  const first = view.entries;
  turns[1].items[0].text = "Changed";
  await view.selectThread("A", { preserveScroll: true });
  assert.equal(first[0], view.entries[0]);
  assert.equal(view.entries[1].text, "Changed");
  turns[0] = { ...turns[0], items: [{ type: "agentMessage", text: "Revised" }] };
  await view.selectThread("A");
  assert.equal(view.entries[0].text, "Revised");
});
