const test = require("node:test");
const assert = require("node:assert/strict");

global.ZoteroCodexModules = {
  Protocol: require("../content/protocol.js"), Markdown: {},
  CodexClient: { getHomeDirectory: () => "/home", clientError: (_id, _args, fallback) => new Error(fallback) },
};
require("../content/localization.js");
require("../content/sidebar.js");
const { SidebarView, SidebarManager } = global.ZoteroCodexModules.Sidebar;

function element() {
  return {
    value: "", hidden: false, children: [], attributes: {}, style: {},
    setAttribute(key, value) { this.attributes[key] = value; },
    removeAttribute(key) { delete this.attributes[key]; },
    addEventListener() {}, append(...nodes) { this.children.push(...nodes); },
    replaceChildren() { this.children = []; }, focus() { this.focused = true; }, scrollIntoView() {},
  };
}

function viewFor() {
  const view = Object.create(SidebarView.prototype);
  Object.assign(view, {
    manager: new SidebarManager({ getPreference: () => "" }),
    context: { pdfPath: "/fixtures/document.pdf" }, skills: [], skillsCwd: "/fixtures",
    skillsLoaded: true, skillsLoading: false, skillsLoadSerial: 0, commandIndex: 0,
    doc: { createElement: () => element(), createElementNS: () => element(), l10n: { setAttributes() {} } },
    elements: {
      input: element(), commandMenu: { ...element(), id: "commands", hidden: true },
      topbar: { getBoundingClientRect: () => ({ bottom: 48 }) },
      composer: { getBoundingClientRect: () => ({ top: 600 }) },
      permissionChoices: {}, choices: {},
    },
    resizeComposer() {}, updateComposerState() {}, showError(error) { throw error; },
  });
  return view;
}

test("slash menu filters skills and supports keyboard selection and dismissal", () => {
  const view = viewFor();
  view.skills = [{ name: "pdf", description: "Read documents" }, { name: "research", description: "Find documents" }];
  view.elements.input.value = "/skills documents";
  view.updateCommandMenu();
  assert.deepEqual(view.commandMatches.map((entry) => entry.name), ["pdf", "research"]);
  let prevented = 0;
  const key = (value) => view.handleCommandKey({ key: value, preventDefault: () => prevented++, stopPropagation() {} });
  const nextRow = view.elements.commandMenu.children[1];
  assert.equal(key("ArrowDown"), true);
  assert.equal(view.commandIndex, 1);
  assert.equal(view.elements.commandMenu.children[1], nextRow);
  assert.equal(nextRow.attributes["aria-selected"], "true");
  assert.equal(view.elements.input.attributes["aria-activedescendant"], nextRow.id);
  assert.equal(key("Tab"), true);
  assert.equal(view.elements.input.value, "$research ");
  assert.equal(view.elements.commandMenu.hidden, true);
  view.elements.input.value = "/";
  view.updateCommandMenu();
  assert.equal(view.commandMatches.some((entry) => entry.name === "approvals"), true);
  assert.equal(key("Escape"), true);
  assert.equal(view.elements.input.attributes["aria-expanded"], "false");
  assert.equal(prevented, 3);
});

test("slash menu stays below the header and fits the space above the composer", () => {
  const view = viewFor();
  view.elements.input.value = "/";
  view.updateCommandMenu();
  assert.equal(view.elements.commandMenu.style.maxHeight, "280px");
  view.elements.composer.getBoundingClientRect = () => ({ top: 250 });
  view.updateCommandMenu();
  assert.equal(view.elements.commandMenu.style.maxHeight, "186px");
});

test("local approval command opens the permission panel during a reply without sending a turn", async () => {
  const view = viewFor();
  view.running = true;
  view.contextEpoch = 1;
  view.images = [];
  view.elements.input.value = "/approvals";
  view.elements.permissionInputs = { approvalPolicy: element() };
  view.elements.permissionsCard = { hidden: true };
  let opened = 0;
  view.togglePopover = (name) => { assert.equal(name, "permissions"); opened++; };
  await view.send();
  assert.equal(opened, 1);
  assert.equal(view.elements.permissionInputs.approvalPolicy.focused, true);
  assert.equal(view.elements.input.value, "");
  assert.equal(view.running, true);
});

test("file paths and unmatched commands can reach normal send handling", () => {
  const view = viewFor();
  view.elements.input.value = "/fixtures/document.pdf";
  view.updateCommandMenu();
  assert.equal(view.elements.commandMenu.hidden, true);
  view.elements.input.value = "/missing-command";
  view.updateCommandMenu();
  assert.deepEqual(view.commandMatches, []);
  const event = { key: "Enter", preventDefault() { throw new Error("must allow send"); } };
  assert.equal(view.handleCommandKey(event), false);
  assert.equal(view.handleCommandKey({ ...event, key: "Tab" }), false);
});

test("slash skill resolution uses the selected chat directory and rejects unknown commands", async () => {
  const view = viewFor();
  view.thread = { cwd: "/other-paper" };
  view.skills = [{ name: "stale" }];
  const calls = [];
  view.client = { listSkills: async (params) => { calls.push(params); return [{ name: "pdf" }]; } };
  assert.equal(await view.resolveSlashInput("/pdf Explain this document"), "$pdf Explain this document");
  assert.deepEqual(calls, [{ cwd: "/other-paper", forceReload: false }]);
  await assert.rejects(view.resolveSlashInput("/stale Explain"), /Unknown command/);
  assert.equal(await view.resolveSlashInput("/fixtures/document.pdf"), "/fixtures/document.pdf");
});

test("late skill discovery cannot populate the next document's menu", async () => {
  const view = viewFor();
  let finish;
  view.client = { listSkills: () => new Promise((resolve) => { finish = resolve; }) };
  const first = view.refreshSkills({ forceReload: true });
  const concurrent = view.refreshSkills();
  view.context = { pdfPath: "/next/document.pdf" };
  finish([{ name: "old-paper-skill" }]);
  assert.deepEqual(await first, []);
  assert.deepEqual(await concurrent, []);
  assert.deepEqual(view.skills, []);
  assert.equal(view.skillsLoaded, false);
});

test("a failed skill lookup waits for another user action before retrying", async () => {
  const view = viewFor();
  view.elements.input.value = "/skills";
  let calls = 0;
  const errors = [];
  view.showError = error => errors.push(error.message);
  view.client = { listSkills: async () => {
    if (++calls === 1) throw new Error("Unavailable");
    return [{ name: "sample" }];
  } };
  await view.refreshSkills({ forceReload: true });
  assert.deepEqual(errors, ["Unavailable"]);
  assert.equal(calls, 1);
  view.updateCommandMenu();
  await view.skillLoadPromise;
  assert.equal(calls, 2);
  assert.equal(view.commandMatches[0].name, "sample");
});

test("a hidden menu ignores skill results from before a catalog change", async () => {
  const view = viewFor();
  let finish;
  view.client = { listSkills: () => new Promise(resolve => { finish = resolve; }) };
  const loading = view.refreshSkills({ forceReload: true });
  view._handleClientEvent({ type: "notification", method: "skills/changed" });
  finish([{ name: "obsolete" }]);
  await loading;
  assert.equal(view.skillsLoading, false);
  assert.equal(view.skillsLoaded, false);
  assert.deepEqual(view.skills, []);
});

test("permission controls persist and update other views without changing active turns", () => {
  const view = viewFor();
  const preferences = new Map();
  let otherUpdates = 0;
  view.running = true;
  view.elements.permissionInputs = Object.fromEntries(
    ["approvalPolicy", "approvalsReviewer", "sandbox", "networkAccess"].map((key) => [key, element()]),
  );
  const controls = view.elements.permissionInputs;
  controls.approvalPolicy.value = "never";
  controls.approvalsReviewer.value = "auto_review";
  controls.sandbox.value = "danger-full-access";
  controls.networkAccess.checked = true;
  view.manager = {
    getPreference: (key) => preferences.get(key),
    setPreference: (key, value) => preferences.set(key, value),
    views: new Map([[1, view], [2, { applyPermissions: () => otherUpdates++ }]]),
  };
  view.savePermissions();
  assert.equal(preferences.get("approvalPolicy"), "never");
  assert.equal(preferences.get("approvalsReviewer"), "auto_review");
  assert.equal(preferences.get("sandbox"), "danger-full-access");
  assert.equal(controls.networkAccess.disabled, true);
  assert.equal(otherUpdates, 1);
  assert.equal(view.running, true);
});
