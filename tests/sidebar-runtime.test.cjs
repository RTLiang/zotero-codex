const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const itemA = { libraryID: 1, id: 101, key: "A" };
const itemB = { libraryID: 1, id: 102, key: "B" };
const imageA = { name: "a.png", dataURL: "data:image/png;base64,AA==" };
const settle = () => new Promise(resolve => setImmediate(resolve));

function fixture(notifier) {
  let hooks;
  const preferences = new Map();
  const client = {
    binaryPath: "/codex",
    subscribe: () => () => {},
    connect: async () => {},
  };
  const context = {
    console,
    ZoteroCodexModules: { Protocol: require("../content/protocol.js") },
    Zotero: {
      getMainWindows: () => [],
      Notifier: notifier,
      Items: {
        getLibraryAndKeyFromID(id) {
          const { libraryID, key } = id === itemA.id ? itemA : itemB;
          return { libraryID, key };
        },
      },
      ItemPaneManager: { registerSection(callbacks) { hooks = callbacks; return "sidebar"; } },
      Reader: { registerEventListener() {} },
    },
  };
  vm.runInNewContext(fs.readFileSync(require.resolve("../content/localization.js"), "utf8"), context);
  vm.runInNewContext(fs.readFileSync(require.resolve("../content/sidebar.js"), "utf8"), context);
  const { SidebarManager, SidebarView } = context.ZoteroCodexModules.Sidebar;

  // Keep the real lifecycle, context transitions, manager and draft operations.
  // Zotero's DOM and conversation services are unavailable in the Node runner.
  SidebarView.prototype.mount = function () {
    this.elements = { input: { value: "" } };
    this.errors = [];
  };
  SidebarView.prototype.destroy = function () { this.destroyed = true; };
  SidebarView.prototype.refreshContext = async function () {
    this.context = this.item ? { itemID: this.item.id } : null;
    return this.context;
  };
  SidebarView.prototype.showError = function (error) { this.errors.push(error); };
  for (const name of [
    "setStatus", "refreshModels", "refreshThreads", "activatePaperConversation",
    "closeImagePreview", "hideCommandMenu", "hidePendingResponse", "clearResponseScrollSpace",
    "cancelEdit", "renderSelections", "renderContextAttachment", "renderRequests", "renderEmpty",
    "updateThreadHeader", "resizeComposer", "updateComposerState", "lockInitialShellHeight",
  ]) SidebarView.prototype[name] = function () {};

  const manager = new SidebarManager({
    client, getPreference: key => preferences.get(key) ?? "", setPreference: (key, value) => preferences.set(key, value),
  });
  manager.init("test");
  const doc = {};
  const body = () => ({ ownerDocument: doc, isConnected: true });
  function render(target, item = itemA, tabType = "library") {
    hooks.onRender({ doc, body: target, item, tabType });
    return manager.views.get(target);
  }
  function select(target, item, tabType = "library") {
    hooks.onItemChange({ body: target, item, tabType, setEnabled() {}, setSectionSummary() {} });
  }
  async function open(target, item = itemA, tabType = "library") {
    const view = render(target, item, tabType);
    await hooks.onAsyncRender({ body: target });
    return view;
  }
  return { manager, hooks, client, body, render, select, open };
}

test("reader scroll memory is opt-in and survives rapid switches and reopening a PDF", () => {
  let observer;
  let paneChanged;
  let paneResized;
  let now = 0;
  const { manager } = fixture({
    registerObserver(callback) { observer = callback; return "scroll-observer"; },
    unregisterObserver() { observer = null; },
  });
  const tabs = new Map([["a", itemA.id], ["b", itemB.id], ["a-reopened", itemA.id]]);
  let reopenedSectionTop = 60;
  const panels = new Map([...tabs.keys()].map(tabId => {
    const scroller = {
      clientHeight: 500, scrollHeight: 2000, scrollTop: 0, getBoundingClientRect: () => ({ top: 0 }),
      scrollTo({ top }) { this.scrollTop = top; },
      children: [{
        dataset: { pane: "codex-sidebar" },
        getBoundingClientRect() {
          const top = (tabId === "a-reopened" ? reopenedSectionTop : 100) - scroller.scrollTop;
          return { top, bottom: top + 1400 };
        },
      }],
    };
    return [tabId, { dataset: { tabId }, tabType: "reader", querySelector: () => scroller }];
  }));
  const deck = {
    selectedPanel: panels.get("a"), children: [panels.get("a"), panels.get("b")],
    addEventListener() {}, removeEventListener() {},
  };
  const win = {
    document: { getElementById: () => deck },
    Zotero_Tabs: {
      selectedID: "a",
      _getTab: id => ({ tab: tabs.has(id) ? { type: "reader", data: { itemID: tabs.get(id) } } : null }),
    },
    MutationObserver: class {
      constructor(callback) { paneChanged = callback; }
      observe() {}
      disconnect() {}
    },
    ResizeObserver: class {
      constructor(callback) { paneResized = callback; }
      observe() {}
      disconnect() {}
    },
    performance: { now: () => now },
    requestAnimationFrame(callback) { frames.add(callback); return callback; },
    cancelAnimationFrame(callback) { frames.delete(callback); },
  };
  const frames = new Set();
  const scroller = () => deck.selectedPanel.querySelector("#zotero-view-item");
  function selectTab(tabId) {
    win.Zotero_Tabs.selectedID = tabId;
    observer?.notify("select", "tab", [tabId]);
    deck.selectedPanel = panels.get(tabId);
    scroller().scrollTop = 0;
  }
  function renderFrame() {
    now += 350;
    const callbacks = [...frames];
    frames.clear();
    for (const callback of callbacks) callback();
  }
  manager.addToWindow(win);
  scroller().scrollTop = 680;
  selectTab("b");
  selectTab("a");
  renderFrame();
  assert.equal(scroller().scrollTop, 0);

  manager.setRememberReaderSidebarScroll(true);
  scroller().scrollTop = 680;
  selectTab("b");
  scroller().scrollTop = 240;
  selectTab("a");
  selectTab("b");
  renderFrame();
  assert.equal(scroller().scrollTop, 240);
  selectTab("a");
  renderFrame();
  assert.equal(scroller().scrollTop, 680);

  scroller().scrollTop = 540;
  selectTab("b");
  tabs.delete("a");
  observer.notify("close", "tab", ["a"]);
  renderFrame();
  win.Zotero_Tabs.selectedID = "a-reopened";
  observer.notify("select", "tab", ["a-reopened"]);
  renderFrame();
  deck.selectedPanel = panels.get("a-reopened");
  deck.selectedPanel._isRendering = true;
  paneChanged();
  renderFrame();
  assert.equal(scroller().scrollTop, 0);
  deck.selectedPanel._isRendering = false;
  renderFrame();
  assert.equal(scroller().scrollTop, 500);
  reopenedSectionTop = 80;
  paneResized();
  renderFrame();
  assert.equal(scroller().scrollTop, 520);

  selectTab("b");
  manager.setRememberReaderSidebarScroll(false);
  renderFrame();
  assert.equal(scroller().scrollTop, 0);
  manager.removeFromWindow(win);
});

test("runtime replacement renders the latest selected document", async () => {
  const f = fixture();
  const body = f.body();
  const original = await f.open(body);
  f.manager.detachRuntimeViews();
  f.select(body, itemB);
  f.render(body, itemB);
  f.manager.restoreRuntimeViews();
  await settle();
  const replacement = f.manager.views.get(body);
  assert.notEqual(replacement, original);
  assert.equal(original.destroyed, true);
  assert.equal(replacement.item, itemB);
  assert.equal(replacement.context.itemID, itemB.id);
});

test("item change alone updates the document restored after reconnect", async () => {
  const f = fixture();
  const body = f.body();
  await f.open(body);
  f.manager.detachRuntimeViews();
  f.select(body, itemB);
  f.manager.restoreRuntimeViews();
  await settle();
  assert.equal(f.manager.views.get(body).context.itemID, itemB.id);
});

test("a reader opened during reconnect is rendered when reconnect finishes", async () => {
  const f = fixture();
  await f.open(f.body());
  f.manager.detachRuntimeViews();
  const reader = f.body();
  f.render(reader, itemB, "reader");
  f.manager.restoreRuntimeViews();
  await settle();
  const view = f.manager.views.get(reader);
  assert.ok(view);
  assert.equal(view.tabType, "reader");
  assert.equal(view.context.itemID, itemB.id);
});

test("destroyed and disconnected panes are not resurrected", async () => {
  const f = fixture();
  const destroyed = f.body();
  const disconnected = f.body();
  await f.open(destroyed);
  await f.open(disconnected);
  f.manager.detachRuntimeViews();
  f.hooks.onDestroy({ body: destroyed });
  disconnected.isConnected = false;
  f.manager.restoreRuntimeViews();
  await settle();
  assert.equal(f.manager.views.has(destroyed), false);
  assert.equal(f.manager.views.has(disconnected), false);
});

test("text and images stay with their document and return when that document is selected again", async () => {
  const f = fixture();
  const body = f.body();
  const original = await f.open(body);
  original.elements.input.value = "Question about A";
  original.images = [imageA];
  f.manager.detachRuntimeViews();
  f.select(body, itemB);
  f.manager.restoreRuntimeViews();
  await settle();
  const view = f.manager.views.get(body);
  assert.equal(view.elements.input.value, "");
  assert.equal(view.images.length, 0);
  f.select(body, { ...itemA });
  await settle();
  assert.equal(view.elements.input.value, "Question about A");
  assert.equal(view.images.length, 1);
  assert.deepEqual({ ...view.images[0] }, imageA);

  // A consumed draft must not reappear on a subsequent visit.
  view.elements.input.value = "";
  view.images = [];
  f.select(body, itemB);
  await settle();
  f.select(body, itemA);
  await settle();
  assert.equal(view.elements.input.value, "");
  assert.equal(view.images.length, 0);
});

test("ordinary paper switching restores each paper's unsent draft", async () => {
  const f = fixture();
  const body = f.body();
  const view = await f.open(body);

  view.elements.input.value = "Question for A";
  view.images = [imageA];
  f.select(body, itemB);
  await settle();
  assert.equal(view.elements.input.value, "");
  assert.equal(view.images.length, 0);

  view.elements.input.value = "Question for B";
  f.select(body, itemA);
  await settle();
  assert.equal(view.elements.input.value, "Question for A");
  assert.deepEqual({ ...view.images[0] }, imageA);

  f.select(body, itemB);
  await settle();
  assert.equal(view.elements.input.value, "Question for B");
});

test("draft restoration preserves text entered while initialization is pending", async () => {
  const f = fixture();
  const body = f.body();
  const original = await f.open(body);
  original.elements.input.value = "Saved A";
  original.images = [imageA];
  f.manager.detachRuntimeViews();
  let release;
  f.client.connect = () => new Promise(resolve => { release = resolve; });
  f.manager.restoreRuntimeViews();
  const view = f.manager.views.get(body);
  view.elements.input.value = "New typing";
  release();
  await settle();
  assert.equal(view.elements.input.value, "New typing");
  assert.equal(view.images.length, 0);
});

test("failed initialization still restores the current document's draft", async () => {
  const f = fixture();
  const body = f.body();
  const original = await f.open(body);
  original.elements.input.value = "Unsaved question";
  original.images = [imageA];
  f.manager.detachRuntimeViews();
  f.client.connect = async () => { throw new Error("offline"); };
  f.manager.restoreRuntimeViews();
  await settle();
  const view = f.manager.views.get(body);
  assert.equal(view.errors[0].message, "offline");
  assert.equal(view.elements.input.value, "Unsaved question");
  assert.deepEqual({ ...view.images[0] }, imageA);
});

test("selection changes during initialization cannot receive another document's draft", async () => {
  const f = fixture();
  const body = f.body();
  const original = await f.open(body);
  original.elements.input.value = "Saved A";
  original.images = [imageA];
  f.manager.detachRuntimeViews();
  let release;
  f.client.connect = () => new Promise(resolve => { release = resolve; });
  f.manager.restoreRuntimeViews();
  const view = f.manager.views.get(body);
  f.select(body, itemB);
  release();
  await settle();
  assert.equal(view.elements.input.value, "");
  assert.equal(view.images.length, 0);
  assert.equal(view.context.itemID, itemB.id);
  f.select(body, itemA);
  await settle();
  assert.equal(view.elements.input.value, "Saved A");
  assert.deepEqual({ ...view.images[0] }, imageA);
});

test("destroying a pane also removes its saved drafts", async () => {
  const f = fixture();
  const body = f.body();
  const original = await f.open(body);
  original.elements.input.value = "Old pane";
  original.images = [imageA];
  f.manager.detachRuntimeViews();
  f.hooks.onDestroy({ body });
  f.render(body);
  f.manager.restoreRuntimeViews();
  await settle();
  const view = f.manager.views.get(body);
  assert.equal(view.elements.input.value, "");
  assert.equal(view.images.length, 0);
});
