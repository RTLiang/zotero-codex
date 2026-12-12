const test = require("node:test");
const assert = require("node:assert/strict");

global.ZoteroCodexModules = {
  Protocol: require("../content/protocol.js"), CodexClient: {}, Markdown: {},
};
require("../content/localization.js");
require("../content/preferences.js");
require("../content/sidebar.js");
const { SidebarView } = global.ZoteroCodexModules.Sidebar;

function mountedView() {
  const listeners = new Map();
  const doc = {
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(listener);
    },
    removeEventListener(type, listener) { listeners.get(type)?.delete(listener); },
    dispatch(type, target, path = [target, doc]) {
      const event = { type, target, composedPath: () => path };
      for (const listener of listeners.get(type) || []) listener(event);
    },
    createElement(tag = "div") {
      return {
        ownerDocument: doc, localName: tag, children: [], dataset: {}, attributes: {}, hidden: false, value: "", listeners: new Map(),
        get childElementCount() { return this.children.length; },
        style: { setProperty() {} },
        classList: {
          values: new Set(),
          add(value) { this.values.add(value); },
          remove(value) { this.values.delete(value); },
          contains(value) { return this.values.has(value); },
          toggle(value, enabled) { if (enabled) this.values.add(value); else this.values.delete(value); },
        },
        setAttribute(key, value) { this.attributes[key] = value; },
        getAttribute(key) { return this.attributes[key]; },
        removeAttribute(key) { delete this.attributes[key]; },
        addEventListener(type, listener) { this.listeners.set(type, listener); },
        removeEventListener(type) { this.listeners.delete(type); },
        click() { this.listeners.get("click")?.({ target: this, currentTarget: this, stopPropagation() {} }); },
        append(...children) {
          for (const child of children) { child.parentNode = this; this.children.push(child); }
        },
        appendChild(child) { this.append(child); return child; },
        prepend(...children) { this.children.unshift(...children); },
        replaceChildren(...children) { this.children = []; this.append(...children); },
        remove() { this.parentNode.children = this.parentNode.children.filter(child => child !== this); },
        contains(target) {
          for (let node = target; node; node = node.parentNode) if (node === this) return true;
          return false;
        },
        querySelector(selector) {
          const children = this.children.flatMap(child => [child, ...(child.children || [])]);
          return children.find(child => selector === "button" ? child.localName === "button"
            : child.attributes?.["aria-selected"] === "true");
        },
        getBoundingClientRect: () => ({ top: 650, bottom: 707 }), focus() { doc.activeElement = this; },
      };
    },
    createElementNS() { return this.createElement(); },
  };
  const view = Object.assign(Object.create(SidebarView.prototype), {
    doc, body: doc.createElement(), manager: {
      getPreference() {},
      modelSettings: () => ({ read: () => "", catalog: () => [], save() {}, refresh: async () => [] }),
    },
    setStatus() {}, applyWorkProcessPreference() {}, renderContextAttachment() {},
    updateComposerState() {}, lockInitialShellHeight() {},
  });
  view.mount();
  return view;
}

test("composer and sent messages expose complete selected text as plain text", () => {
  const view = mountedView();
  const selection = { id: "sample-selection", pageNumber: 3, text: `${"A sample passage. ".repeat(12)}\n<plain text>` };
  view.context = { attachmentID: 2 };
  view.images = [];
  view.manager.getSelections = () => [selection];
  view.manager.getLiveSelection = () => null;
  const removed = [];
  view.manager.removeSelection = (attachment, id) => removed.push([attachment, id]);
  SidebarView.prototype.renderContextAttachment.call(view);
  const flatten = node => [node, ...node.children.flatMap(flatten)];
  const nodes = flatten(view.elements.attachments);
  assert.equal(view.elements.attachments.hidden, false);
  const text = nodes.find(node => node.className === "zcs-selection-text");
  assert.equal(text.textContent, selection.text);
  assert.equal(text.children.length, 0);
  nodes.find(node => node.className === "zcs-attachment-remove").click();
  assert.deepEqual(removed, [[2, selection.id]]);

  const entry = view.appendEntry({ role: "user", text: "", selections: [selection] });
  const quote = flatten(entry).find(node => node.className === "zcs-selection-text");
  assert.equal(quote.textContent, selection.text);
  assert.equal(quote.children.length, 0);
});

test("each completed reply shows its own completion time", () => {
  const view = mountedView();
  const first = view.appendEntry({ role: "assistant", completedAt: 1796340000 });
  view.appendEntry({ role: "user" });
  const second = view.appendEntry({ role: "assistant", completedAt: 1796343600 });
  view.appendEntry({ role: "user" });
  const streaming = view.appendEntry({ role: "assistant" }, { streaming: true });
  const replyTime = node => node.children.flatMap(child => child.children)
    .find(child => child.localName === "time")?.dateTime;
  assert.equal(replyTime(first), new Date(1796340000 * 1000).toISOString());
  assert.equal(replyTime(second), new Date(1796343600 * 1000).toISOString());
  assert.equal(replyTime(streaming), undefined);
});

test("paper context stays out of the composer while the add menu remains available", () => {
  const view = mountedView();
  view.context = { attachmentID: 2, title: "Sample document", pdfPath: "/fixtures/document.pdf" };
  view.images = [];
  view.manager.getPreference = () => false;
  view.manager.getSelections = () => [];
  view.manager.getLiveSelection = () => null;
  SidebarView.prototype.renderContextAttachment.call(view);
  const flatten = node => [node, ...node.children.flatMap(flatten)];
  const attachment = flatten(view.elements.attachments);
  assert.equal(view.elements.attachments.hidden, true);
  assert.ok(!attachment.some(node => node.textContent === "Sample document"));
  assert.ok(!attachment.some(node => node.className === "zcs-attachment-remove"));
  assert.ok(!flatten(view.elements.root).some(node => /zcs-context-mode|zcs-context-option/u.test(node.className || "")));
  view.elements.contextAddButton.click();
  assert.equal(view.elements.contextPopover.hidden, false);
  assert.ok(view.elements.contextPopover.children.includes(view.elements.imageOption));
  assert.ok(view.elements.contextPopover.children.includes(view.elements.generateImageOption));
});

test("opening the chat picker loads history on demand", () => {
  const view = mountedView();
  let loads = 0;
  view.renderThreadPicker = () => {};
  view.refreshThreads = async () => { loads++; };
  view.togglePopover("threads");
  assert.equal(loads, 1);
  view.togglePopover("threads");
  assert.equal(loads, 1);
});

test("the native section summary follows the active chat and clears for a new chat", async () => {
  const view = mountedView();
  view.item = { id: 1 };
  view.threads = [{ id: "first", name: "Sample discussion" }];
  view.threadID = "first";
  view.sectionSummaryRevision = 0;
  view.setSectionSummary = value => { view.summary = value; };
  view.renderThreadPicker = () => {};
  view.updateThreadHeader();
  assert.equal(view.summary, "Sample discussion");
  view.threads[0].name = "Updated discussion";
  view.updateThreadHeader();
  assert.equal(view.summary, "Updated discussion");
  view.threadID = "";
  view.thread = null;
  view.updateThreadHeader();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(view.summary, "New chat");
  view.item = null;
  view.updateThreadHeader();
  assert.equal(view.summary, "");
});

test("a pending new-chat translation cannot overwrite a selected chat's native title", async () => {
  const view = mountedView();
  let translate;
  view.doc.l10n = { formatValue: () => new Promise(resolve => { translate = resolve; }) };
  view.item = { id: 1 };
  view.threads = [];
  view.sectionSummaryRevision = 0;
  view.setSectionSummary = value => { view.summary = value; };
  view.renderThreadPicker = () => {};
  view.updateThreadHeader();
  view.threadID = "second";
  view.thread = { id: "second", name: "Another discussion" };
  view.updateThreadHeader();
  translate("New chat");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(view.summary, "Another discussion");
});

test("permission controls do not dismiss their panel on Zotero's retargeted click", () => {
  const view = mountedView();
  view.togglePopover("permissions");
  const select = view.elements.permissionInputs.approvalPolicy;
  view.doc.dispatch("pointerdown", select);
  view.doc.dispatch("mousedown", select);
  const chromeWindow = {};
  view.doc.dispatch("mouseup", { localName: "menuitem" });
  view.doc.dispatch("click", chromeWindow, [chromeWindow, view.doc]);
  assert.equal(view.elements.permissionsCard.hidden, false);
});

test("permission choices support keyboard navigation and Escape closes only the option list", () => {
  const view = mountedView();
  const preferences = new Map();
  Object.assign(view.manager, {
    getPreference: key => preferences.get(key),
    setPreference: (key, value) => preferences.set(key, value),
    views: new Map([[1, view]]),
  });
  view.togglePopover("permissions");
  const choice = view.elements.choices.approvalsReviewer;
  const key = value => choice.field.listeners.get("keydown")({
    key: value, currentTarget: choice.field, target: view.doc.activeElement,
    preventDefault() {}, stopPropagation() {},
  });
  choice.button.focus();
  key("ArrowDown");
  assert.equal(view.doc.activeElement.dataset.value, "user");
  key("Enter");
  assert.equal(preferences.get("approvalsReviewer"), "user");
  choice.button.click();
  key("Escape");
  assert.equal(choice.options.hidden, true);
  assert.equal(view.elements.permissionsCard.hidden, false);
  assert.equal(view.doc.activeElement, choice.button);
});

test("permission choices update other sidebars during a reply without changing the active turn", () => {
  const view = mountedView();
  const other = mountedView();
  const preferences = new Map();
  const manager = {
    getPreference: key => preferences.get(key),
    setPreference: (key, value) => preferences.set(key, value),
    views: new Map([[1, view], [2, other]]),
  };
  view.manager = other.manager = manager;
  view.running = true;
  view.turnID = "active-turn";
  view.togglePopover("permissions");
  view.elements.permissionInputs.sandbox.click();
  view.elements.choices.sandbox.options.children.find(option => option.dataset.value === "workspace-write").click();
  assert.equal(other.elements.permissionInputs.sandbox.value, "workspace-write");
  assert.equal(other.elements.permissionsButton.dataset.access, "workspace-write");
  assert.equal(view.running, true);
  assert.equal(view.turnID, "active-turn");
});

test("pressing outside dismisses the panel while pressing its controls keeps it open", () => {
  const view = mountedView();
  view.togglePopover("permissions");
  view.doc.dispatch("pointerdown", view.elements.permissionInputs.sandbox);
  assert.equal(view.elements.permissionsCard.hidden, false);
  view.doc.dispatch("pointerdown", view.body);
  assert.equal(view.elements.permissionsCard.hidden, true);
});

test("Escape returns focus from each popover to its own trigger", () => {
  const view = mountedView();
  view.renderModelControls = () => {};
  for (const [name, control, trigger] of [
    ["permissions", view.elements.permissionInputs.approvalPolicy, view.elements.permissionsButton],
    ["model", view.elements.modelChoice, view.elements.modelTrigger],
    ["context", view.elements.imageOption, view.elements.contextAddButton],
  ]) {
    view.togglePopover(name);
    control.focus();
    const event = { key: "Escape", prevented: false, preventDefault() { this.prevented = true; }, stopPropagation() {} };
    view.handlers.dismissKeydown(event);
    assert.equal(event.prevented, true);
    assert.ok(view.doc.activeElement === trigger, `${name} returns focus to its trigger`);
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
  }
});

test("closing popovers after an outside press preserves the user's new focus", () => {
  const view = mountedView();
  view.togglePopover("permissions");
  view.elements.input.focus();
  view.doc.dispatch("pointerdown", view.elements.input);
  view.closePopovers();
  assert.equal(view.doc.activeElement, view.elements.input);
});

test("Escape closes a chat's context menu before its picker and restores the row", () => {
  const view = mountedView();
  const row = view.doc.createElement("button");
  view.elements.threadList.append(row);
  view.elements.threadPopover.hidden = false;
  view.openThreadContextMenu("sample-chat", 100, 100, row);
  view.handlers.dismissKeydown({ key: "Escape", preventDefault() {}, stopPropagation() {} });
  assert.equal(view.elements.threadContextMenu.hidden, true);
  assert.equal(view.elements.threadPopover.hidden, false);
  assert.ok(view.doc.activeElement === row);
  view.handlers.dismissKeydown({ key: "Escape", preventDefault() {}, stopPropagation() {} });
  assert.equal(view.elements.threadPopover.hidden, true);
  assert.ok(view.doc.activeElement === view.elements.threadButton);
});

test("permission names include their field and the current selected value", () => {
  const view = mountedView();
  const preferences = new Map();
  view.manager.getPreference = key => preferences.get(key);
  view.manager.setPreference = (key, value) => preferences.set(key, value);
  view.manager.views = new Map([[1, view]]);
  view.togglePopover("permissions");
  const choice = view.elements.choices.sandbox;
  const fieldLabel = choice.field.children[0];
  assert.deepEqual(choice.button.getAttribute("aria-labelledby").split(" "), [fieldLabel.id, choice.text.id]);
  assert.ok(choice.text.id);
  assert.equal(choice.text.textContent, "Read only");
  choice.button.click();
  choice.options.children.find(option => option.dataset.value === "workspace-write").click();
  assert.equal(choice.text.textContent, "Write in the working folder");
});

test("the model trigger describes its current model, effort and visible speed", () => {
  const view = mountedView();
  view.models = [{ model: "sample-model", displayName: "Sample model", supportedReasoningEfforts: ["low"], serviceTiers: [{ id: "priority" }] }];
  view.applyModelSelection("sample-model", "low", "priority");
  const { modelTrigger, modelTriggerName, modelTriggerEffort, modelTriggerSpeed } = view.elements;
  assert.equal(modelTrigger.getAttribute("aria-describedby"), [modelTriggerName.id, modelTriggerEffort.id, modelTriggerSpeed.id].join(" "));
  assert.ok(modelTriggerName.id);
  view.applyModelSelection("sample-model", "low", "default");
  assert.equal(modelTrigger.getAttribute("aria-describedby"), [modelTriggerName.id, modelTriggerEffort.id].join(" "));
});

test("AX presentation follows the host state and stops observing when destroyed", t => {
  const original = global.Services;
  t.after(() => { global.Services = original; });
  const observers = new Set();
  global.Services = {
    appinfo: { accessibilityEnabled: false },
    obs: {
      addObserver(observer, topic) { assert.equal(topic, "a11y-init-or-shutdown"); observers.add(observer); },
      removeObserver(observer, topic) { assert.equal(topic, "a11y-init-or-shutdown"); observers.delete(observer); },
    },
  };
  const view = mountedView();
  assert.equal(view.elements.root.classList.contains("zcs-ax"), false);
  assert.equal(observers.size, 1);
  for (const observer of observers) observer.observe(null, "a11y-init-or-shutdown", "1");
  assert.equal(view.elements.root.classList.contains("zcs-ax"), true);
  for (const observer of observers) observer.observe(null, "a11y-init-or-shutdown", "0");
  assert.equal(view.elements.root.classList.contains("zcs-ax"), false);
  view.pendingRequests = new Map();
  view.hidePendingResponse = () => {};
  view.destroy();
  assert.equal(observers.size, 0);
});

test("a retargeted pointer inside the composed path does not dismiss the model panel", () => {
  const view = mountedView();
  view.renderModelControls = () => {};
  view.togglePopover("model");
  const host = {};
  view.doc.dispatch("pointerdown", host, [view.elements.modelChoice, view.elements.modelPopover, host]);
  assert.equal(view.elements.modelPopover.hidden, false);
});

test("destroying a sidebar removes its outside-pointer listener", () => {
  const view = mountedView();
  view.pendingRequests = new Map();
  view.hidePendingResponse = () => {};
  view.togglePopover("permissions");
  view.destroy();
  view.doc.dispatch("pointerdown", view.body);
  assert.equal(view.elements.permissionsCard.hidden, false);
});

test("footer model, reasoning and speed choices leave defaults intact and new chats use defaults", () => {
  const view = mountedView();
  const defaults = { model: "first", reasoningEffort: "high", serviceTier: "default" };
  const preferences = new Map(Object.entries(defaults));
  view.manager.getPreference = key => preferences.get(key);
  view.manager.setPreference = (key, value) => preferences.set(key, value);
  view.models = [
    { model: "first", displayName: "First", supportedReasoningEfforts: ["low", "high"], defaultReasoningEffort: "high", serviceTiers: [] },
    { model: "second", displayName: "Second", supportedReasoningEfforts: ["low", "high"], defaultReasoningEffort: "high", serviceTiers: [{ id: "priority", name: "Fast", description: "Faster responses" }] },
  ];
  view.threadID = "sample-current-chat";
  view.thread = { model: "first", reasoningEffort: "high" };
  view.applyModelSelection("first", "high");
  view.togglePopover("model");
  const modelOption = view.elements.modelOptions.children[1];
  view.doc.dispatch("pointerdown", modelOption);
  modelOption.click();
  assert.equal(view.elements.modelChoiceText.textContent, "Second");
  assert.equal(view.elements.modelTriggerName.textContent, "Second");
  assert.equal(preferences.get("model"), "first");
  const effortOption = view.elements.effortOptions.children[0];
  view.doc.dispatch("pointerdown", effortOption);
  effortOption.click();
  assert.equal(view.elements.effortChoiceText.textContent, "Low");
  assert.equal(view.elements.modelTriggerEffort.textContent, "Low");
  assert.equal(preferences.get("reasoningEffort"), "high");
  const fastOption = view.elements.speedOptions.children[1];
  assert.equal(fastOption.dataset.value, "priority");
  fastOption.click();
  assert.equal(preferences.get("serviceTier"), "default");
  assert.equal(view.selectedServiceTier, "priority");
  assert.equal(view.elements.modelTriggerSpeed.hidden, false);
  view.setModels([...view.models]);
  assert.equal(view.selectedModel, "second");
  assert.equal(view.selectedEffort, "low");
  assert.equal(view.selectedServiceTier, "priority", "catalog refresh keeps the current chat's speed");
  view.elements.modelOptions.children[0].click();
  assert.equal(view.selectedServiceTier, "default");
  assert.equal(view.elements.speedOptions.children.length, 1);
  assert.equal(view.elements.modelTriggerSpeed.hidden, true);
  assert.equal(view.elements.modelPopover.hidden, false);
  view.elements.modelOptions.children[1].click();
  view.elements.speedOptions.children[1].click();
  assert.equal(view.selectedModel, "second");
  assert.equal(view.selectedServiceTier, "priority");
  view.manager.clearPaperThread = () => {};
  for (const method of ["hidePendingResponse", "clearResponseScrollSpace", "cancelEdit", "renderEmpty", "updateThreadHeader"]) {
    view[method] = () => {};
  }
  view.newTask();
  assert.equal(view.selectedModel, defaults.model);
  assert.equal(view.selectedEffort, defaults.reasoningEffort);
  assert.equal(view.selectedServiceTier, defaults.serviceTier);
  for (const [key, value] of Object.entries(defaults)) assert.equal(preferences.get(key), value);
});

test("permission fields use the model choice control and persist mouse selections without dismissing the panel", () => {
  const view = mountedView();
  const preferences = new Map();
  Object.assign(view.manager, {
    getPreference: key => preferences.get(key),
    setPreference: (key, value) => preferences.set(key, value),
    views: new Map([[1, view]]),
  });
  view.togglePopover("permissions");
  for (const [key, value] of [["approvalPolicy", "never"], ["approvalsReviewer", "auto_review"], ["sandbox", "workspace-write"]]) {
    const button = view.elements.permissionInputs[key];
    assert.equal(button.localName, "button");
    view.doc.dispatch("pointerdown", button);
    button.click();
    const choice = view.elements.choices[key];
    assert.equal(choice.options.hidden, false);
    assert.equal(button.getAttribute("aria-expanded"), "true");
    const option = choice.options.children.find(child => child.dataset.value === value);
    view.doc.dispatch("pointerdown", option);
    option.click();
    assert.equal(preferences.get(key), value);
    assert.equal(button.value, value);
    assert.equal(button.getAttribute("aria-expanded"), "false");
    assert.equal(choice.options.hidden, true);
    assert.equal(view.elements.permissionsCard.hidden, false);
  }
  view.togglePopover("permissions");
  view.togglePopover("permissions");
  assert.equal(view.elements.permissionInputs.sandbox.value, "workspace-write");
});

test("only one permission list opens at a time and full access keeps network access enabled", () => {
  const view = mountedView();
  const preferences = new Map();
  Object.assign(view.manager, {
    getPreference: key => preferences.get(key),
    setPreference: (key, value) => preferences.set(key, value),
    views: new Map([[1, view]]),
  });
  view.togglePopover("permissions");
  view.elements.permissionInputs.approvalPolicy.click();
  view.elements.permissionInputs.sandbox.click();
  assert.equal(view.elements.choices.approvalPolicy.options.hidden, true);
  const full = view.elements.choices.sandbox.options.children.find(option => option.dataset.value === "danger-full-access");
  full.click();
  assert.equal(view.elements.permissionInputs.networkAccess.checked, true);
  assert.equal(view.elements.permissionInputs.networkAccess.disabled, true);
  assert.equal(preferences.get("networkAccess"), true);
});


test("waiting feedback shows only status without elapsed time across phases", t => {
  t.mock.timers.enable({ apis: ["Date", "setInterval"], now: 1000 });
  const view = mountedView();
  view.showPendingResponse();
  t.after(() => view.hidePendingResponse());
  const label = () => view.pendingResponseNode.children.find(child => child.className === "zcs-pending-response-label");
  const elapsed = () => view.pendingResponseNode.children.find(child => child.className === "zcs-pending-response-elapsed");
  const hint = () => view.pendingResponseNode.children.find(child => child.className === "zcs-pending-response-hint");
  assert.equal(label().textContent, "Working…");
  assert.equal(elapsed(), undefined);
  assert.equal(hint(), undefined);
  assert.equal(view.pendingResponseNode.parentNode, view.elements.waitingArea);
  assert.equal(view.elements.waitingArea.hidden, false);
  t.mock.timers.tick(20000);
  assert.equal(elapsed(), undefined);
  t.mock.timers.tick(1000);
  assert.equal(elapsed(), undefined);
  assert.equal(hint(), undefined);
  view.showPendingResponse("interactive");
  assert.equal(label().textContent, "Generating interactive view…");
  assert.equal(elapsed(), undefined);
  const pending = view.pendingResponseNode;
  view.hidePendingResponse();
  t.mock.timers.tick(5000);
  assert.equal(pending.children.length, 1);
  assert.equal(view.elements.transcript.children.includes(pending), false);
  assert.equal(view.elements.waitingArea.hidden, true);
  view.showPendingResponse();
  assert.equal(elapsed(), undefined);
});

test("settings select only catalog models and keep the choice inside the plugin", async () => {
  const preferences = new Map();
  const models = [
    { model: "sample-default", displayName: "Sample default", isDefault: true, supportedReasoningEfforts: [] },
    { model: "sample-alternative", displayName: "Sample alternative", supportedReasoningEfforts: [] },
  ];
  const manager = new global.ZoteroCodexModules.Sidebar.SidebarManager({
    client: { listModels: async () => models },
    getPreference: key => preferences.get(key),
    setPreference: (key, value) => preferences.set(key, value),
  });
  const view = mountedView();
  view.manager = manager;
  manager.views.set(1, view);
  await manager.refreshModelCatalog();
  const root = view.doc.createElement();
  global.ZoteroCodexModules.Preferences.mountModels(root, manager.modelSettings());
  const select = root.children.find(node => node.className === "zcs-default-model-select");
  assert.deepEqual(select.children.map(option => option.value), ["", "sample-default", "sample-alternative"]);
  select.value = "sample-alternative";
  select.listeners.get("change")();
  assert.deepEqual([...preferences], [["model", "sample-alternative"]]);
  assert.equal(view.selectedModel, "sample-alternative");
  view.threadID = "sample-existing-chat";
  select.value = "";
  select.listeners.get("change")();
  assert.equal(preferences.get("model"), "");
  assert.equal(view.selectedModel, "sample-alternative", "changing the default leaves existing chats alone");
  view.threadID = "";
  select.listeners.get("change")();
  assert.equal(view.selectedModel, "sample-default");
  manager.modelSettings().save("sample-not-listed");
  assert.equal(preferences.get("model"), "");
});

test("model refresh falls back when a saved model disappears and preserves the catalog on failure", async () => {
  const models = [
    { model: "sample-other", supportedReasoningEfforts: [] },
    { model: "sample-default", isDefault: true, supportedReasoningEfforts: [] },
  ];
  const preferences = new Map([["model", "sample-removed"]]);
  let requests = 0, resolve;
  const client = { listModels: () => { requests++; return new Promise(done => { resolve = done; }); } };
  const manager = new global.ZoteroCodexModules.Sidebar.SidebarManager({
    client, getPreference: key => preferences.get(key), setPreference: (key, value) => preferences.set(key, value),
  });
  const view = mountedView();
  view.manager = manager;
  view.selectedModel = "sample-removed";
  manager.views.set(1, view);
  const root = view.doc.createElement();
  global.ZoteroCodexModules.Preferences.mountModels(root, manager.modelSettings());
  const select = root.children.find(node => node.className === "zcs-default-model-select");
  const button = root.children.find(node => node.className === "zcs-settings-actions").children[0];
  const status = root.children.find(node => node.className === "zcs-model-settings-status");
  const pending = button.listeners.get("click")();
  const second = manager.refreshModelCatalog();
  assert.equal(button.disabled, true);
  assert.equal(select.disabled, true);
  assert.equal(requests, 1);
  resolve(models);
  await Promise.all([pending, second]);
  assert.equal(view.selectedModel, "sample-default");
  assert.equal(preferences.get("model"), "");
  assert.equal(select.value, "");
  assert.equal(button.disabled, false);
  assert.match(status.textContent, /refreshed \(2\)/);
  preferences.set("model", "sample-other");
  client.listModels = async () => { throw new Error("Sample catalog unavailable"); };
  const options = select.children;
  await button.listeners.get("click")();
  assert.equal(select.children, options);
  assert.equal(manager.modelCatalog, models);
  assert.equal(preferences.get("model"), "sample-other");
  assert.match(status.textContent, /Sample catalog unavailable/);
  assert.equal(button.disabled, false);
});

test("default reasoning and Fast save immediately for new chats and follow model capabilities", async () => {
  const preferences = new Map();
  const models = [
    { model: "sample-default", isDefault: true, supportedReasoningEfforts: ["low", "high"],
      defaultReasoningEffort: "high", serviceTiers: [{ id: "priority" }] },
    { model: "sample-basic", supportedReasoningEfforts: ["low"], defaultReasoningEffort: "low", serviceTiers: [] },
  ];
  const manager = new global.ZoteroCodexModules.Sidebar.SidebarManager({
    client: { listModels: async () => models },
    getPreference: key => preferences.get(key), setPreference: (key, value) => preferences.set(key, value),
  });
  const view = mountedView();
  view.manager = manager;
  manager.views.set(1, view);
  await manager.refreshModelCatalog();
  const root = view.doc.createElement();
  const settings = global.ZoteroCodexModules.Preferences.mountModels(root, manager.modelSettings());
  const select = root.children.find(node => node.className === "zcs-default-model-select");
  const effort = root.children.find(node => node.className === "zcs-default-reasoning-select");
  const fast = root.children.find(node => node.className === "zcs-default-fast-label").children[0];
  assert.deepEqual(effort.children.map(option => option.value), ["", "low", "high"]);
  assert.equal(effort.value, "");
  assert.equal(fast.disabled, false);
  effort.value = "low";
  effort.listeners.get("change")();
  fast.checked = true;
  fast.listeners.get("change")();
  assert.equal(preferences.get("reasoningEffort"), "low");
  assert.equal(preferences.get("serviceTier"), "priority");
  assert.equal(view.selectedEffort, "low");
  assert.equal(view.selectedServiceTier, "priority");
  view.threadID = "sample-existing-chat";
  effort.value = "high";
  effort.listeners.get("change")();
  fast.checked = false;
  fast.listeners.get("change")();
  assert.equal(view.selectedEffort, "low");
  assert.equal(view.selectedServiceTier, "priority");
  assert.equal(preferences.get("serviceTier"), "default");
  view.threadID = "";
  select.value = "sample-basic";
  select.listeners.get("change")();
  assert.deepEqual(effort.children.map(option => option.value), ["", "low"]);
  assert.equal(effort.value, "");
  assert.equal(view.selectedEffort, "low");
  assert.equal(view.selectedServiceTier, "default");
  assert.equal(fast.checked, false);
  assert.equal(fast.disabled, true);
  manager.modelSettings().save("priority", "serviceTier");
  manager.modelSettings().save("ultra", "reasoningEffort");
  assert.equal(preferences.get("serviceTier"), "default");
  assert.equal(preferences.get("reasoningEffort"), "high");
  effort.value = "";
  effort.listeners.get("change")();
  assert.equal(preferences.get("reasoningEffort"), "");
  assert.equal(view.selectedEffort, "low");
  settings.update([]);
  assert.equal(effort.disabled, true);
  assert.equal(fast.disabled, true);
});

test("collapsed work history renders its body once on first expansion", () => {
  const view = mountedView();
  const details = view.appendProcessGroup([{ role: "activity", text: "Example", item: { type: "sample" } }]);
  assert.equal(details.children.length, 1);
  details.open = true;
  details.listeners.get("toggle")();
  assert.equal(details.children.length, 2);
  const body = details.children[1];
  assert.equal(body.children.length, 1);
  details.open = false;
  details.listeners.get("toggle")();
  details.open = true;
  details.listeners.get("toggle")();
  assert.equal(details.children.length, 2);
  assert.equal(details.children[1], body);
});
