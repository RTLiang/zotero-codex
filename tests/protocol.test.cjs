const test = require("node:test");
const assert = require("node:assert/strict");
const Protocol = require("../content/protocol.js");

test("uses the default permission policy and preserves explicit access settings", () => {
  assert.deepEqual(Protocol.normalizePermissions({ approvalPolicy: "invalid", sandbox: "invalid", networkAccess: "true" }), {
    approvalPolicy: "on-request", approvalsReviewer: "auto_review", sandbox: "read-only", networkAccess: true,
  });
  assert.deepEqual(Protocol.normalizePermissions({ approvalsReviewer: "user", networkAccess: false }), {
    approvalPolicy: "on-request", approvalsReviewer: "user", sandbox: "read-only", networkAccess: false,
  });
  const selected = { approvalPolicy: "never", approvalsReviewer: "auto_review", sandbox: "workspace-write", networkAccess: true };
  assert.deepEqual(Protocol.normalizePermissions(selected), selected);
});

test("lists enabled skills once and uses their public descriptions", () => {
  const skills = Protocol.normalizeSkillList({ data: [{ skills: [
    { name: "pdf", path: "/skills/pdf/SKILL.md", enabled: true, interface: { displayName: "Read PDFs", shortDescription: "Inspect documents" } },
    { name: "PDF", path: "/other/pdf/SKILL.md", enabled: true },
    { name: "disabled", path: "/skills/disabled/SKILL.md", enabled: false },
    { name: "missing-path", enabled: true },
  ] }] });
  assert.equal(skills.length, 1);
  assert.equal(skills[0].displayName, "Read PDFs");
  assert.equal(skills[0].description, "Inspect documents");
});

test("parses local slash commands and exact skill names without consuming file paths", () => {
  const skills = [{ name: "pdf" }, { name: "Make Bot UI" }];
  assert.deepEqual(Protocol.parseSlashCommand(" /SKILLS pdf ", skills), { kind: "command", name: "skills", argument: "pdf" });
  assert.deepEqual(Protocol.parseSlashCommand("/approvals"), { kind: "command", name: "approvals", argument: "" });
  assert.deepEqual(Protocol.parseSlashCommand("/PDF Explain this document", skills), { kind: "skill", text: "$pdf Explain this document" });
  assert.deepEqual(Protocol.parseSlashCommand("/Make Bot UI Build this", skills), { kind: "skill", text: "$Make Bot UI Build this" });
  assert.deepEqual(Protocol.parseSlashCommand("/pdf-extra", skills), { kind: "unknown" });
  assert.equal(Protocol.parseSlashCommand("/Users/fixture/document.pdf", skills), null);
  assert.equal(Protocol.parseSlashCommand("Explain /pdf", skills), null);
  assert.deepEqual(Protocol.referencedSkills("Use $pdf and $Make Bot UI today; $pdf-extra is separate", skills), skills);
  assert.deepEqual(Protocol.referencedSkills("$pdf-extra", skills), []);
});

test("normalizes and orders shared Codex tasks", () => {
  const rows = Protocol.normalizeThreadList({
    data: [
      { id: "older", preview: "Older task", recencyAt: 10 },
      { id: "newer", name: "New task", recencyAt: 20 },
      { preview: "invalid" },
    ],
  });
  assert.deepEqual(rows.map((row) => row.id), ["newer", "older"]);
  assert.equal(rows[0].label, "New task");
});

test("filters the recent-task picker and formats relative time by locale", () => {
  const threads = [
    { id: "a", label: "Zotero 文档摘要", cwd: "/fixtures" },
    { id: "b", label: "修复 Swift 项目", cwd: "/code" },
  ];
  assert.deepEqual(Protocol.filterThreads(threads, "zotero").map((row) => row.id), ["a"]);
  assert.deepEqual(Protocol.filterThreads(threads, "CODE").map((row) => row.id), ["b"]);
  assert.equal(
    Protocol.relativeThreadTime(
      1_700_000_000_000,
      1_700_000_000_000 + 5 * 60 * 1000,
      "en-US",
    ),
    "5 minutes ago",
  );
  assert.equal(
    Protocol.relativeThreadTime(
      1_700_000_000,
      1_700_000_000_000 + 2 * 60 * 60 * 1000,
      "zh-CN",
    ),
    "2小时前",
  );
});

test("normalizes the account model catalog and its reasoning efforts", () => {
  const models = Protocol.normalizeModelList({
    data: [
      {
        id: "astra",
        model: "gpt-6-astra",
        displayName: "GPT-6-Astra",
        isDefault: true,
        defaultReasoningEffort: "medium",
        supportedReasoningEfforts: [
          { reasoningEffort: "low", description: "Fast" },
          { reasoningEffort: "medium", description: "Balanced" },
        ],
        serviceTiers: [{ id: "priority", name: "Fast", description: "Faster responses" }],
      },
      { model: "hidden", isHidden: true },
      { displayName: "invalid" },
    ],
  });
  assert.deepEqual(models.map((model) => model.model), ["gpt-6-astra"]);
  assert.deepEqual(models[0].supportedReasoningEfforts, ["low", "medium"]);
  assert.deepEqual(models[0].serviceTiers, [{ id: "priority", name: "Fast", description: "Faster responses" }]);
});

test("resolves a valid model and falls back to its supported default effort", () => {
  const models = [
    {
      model: "gpt-6-astra",
      isDefault: true,
      defaultReasoningEffort: "medium",
      supportedReasoningEfforts: ["low", "medium", "high"],
    },
    {
      model: "gpt-5.6-luna",
      defaultReasoningEffort: "low",
      supportedReasoningEfforts: ["low", "medium"],
    },
  ];
  assert.deepEqual(
    Protocol.resolveModelSelection(models, "gpt-5.6-luna", "ultra"),
    { model: "gpt-5.6-luna", effort: "low", modelInfo: models[1] },
  );
  assert.equal(Protocol.resolveModelSelection(models).model, "gpt-6-astra");
});

test("flattens full turn history for the sidebar", () => {
  const entries = Protocol.flattenTurns([
    {
      id: "turn-1",
      completedAt: 1796340000,
      items: [
        { id: "u1", type: "userMessage", content: [{ type: "text", text: "解释这个文档" }] },
        { id: "a1", type: "agentMessage", phase: "commentary", text: "正在读取。" },
        { id: "t1", type: "webSearch", query: "example document" },
        { id: "a2", type: "agentMessage", phase: "final", text: "内容摘要如下。" },
      ],
    },
  ]);
  assert.deepEqual(entries.map((entry) => entry.role), [
    "user",
    "assistant",
    "activity",
    "assistant",
  ]);
  assert.equal(entries[1].phase, "commentary");
  assert.equal(entries[3].completedAt, 1796340000);
  assert.match(entries[2].text, /Web search/u);
  assert.equal(entries[2].item.query, "example document");
  assert.equal(
    Protocol.activityDescriptor(entries[2].item).l10nID,
    "zotero-codex-activity-web-search",
  );
});

test("builds native Codex image input and restores images from task history", () => {
  const dataURL = "data:image/png;base64,iVBORw0KGgo=";
  assert.deepEqual(
    Protocol.buildTurnInput("看这张图", [
      { url: dataURL },
      { path: "/tmp/chart.png", detail: "high" },
    ]),
    [
      { type: "text", text: "看这张图" },
      { type: "image", url: dataURL, detail: "auto" },
      { type: "localImage", path: "/tmp/chart.png", detail: "high" },
    ],
  );
  const [entry] = Protocol.flattenTurns([{
    id: "turn-image",
    items: [{
      id: "user-image",
      type: "userMessage",
      content: [{ type: "image", url: dataURL }],
    }],
  }]);
  assert.equal(entry.text, "");
  assert.deepEqual(entry.images, [{ type: "image", url: dataURL, detail: null }]);
});

test("renders completed generated images outside the collapsible work process", () => {
  const png = "iVBORw0KGgoAAAANSUhEUg==";
  const entries = Protocol.flattenTurns([{
    id: "turn-imagegen",
    items: [
      {
        id: "prompt",
        type: "userMessage",
        content: [
          { type: "text", text: "$imagegen Draw a diagram" },
          { type: "skill", name: "imagegen", path: "/tmp/imagegen/SKILL.md" },
        ],
      },
      { id: "generated", type: "imageGeneration", status: "completed", result: png },
      { id: "reply", type: "agentMessage", phase: "final", text: "Done" },
    ],
  }]);
  assert.equal(entries[0].text, "$imagegen Draw a diagram");
  assert.deepEqual(entries.map((entry) => entry.role), ["user", "generatedImage", "assistant"]);
  assert.equal(entries[1].images[0].url, `data:image/png;base64,${png}`);
  assert.deepEqual(
    Protocol.groupTranscriptEntries(entries).map((entry) => entry.role),
    ["user", "generatedImage", "assistant"],
  );
  assert.equal(Protocol.generatedImageSource({
    type: "imageGeneration", status: "failed", result: png,
  }), "");
  assert.equal(Protocol.generatedImageSource({
    type: "imageGeneration", status: "completed", result: "<svg onload=alert(1)>\n",
  }), "");
});

test("keeps final and phase-less assistant messages visible while CoT is hidden", () => {
  assert.equal(Protocol.normalizeMessagePhase("commentary"), "commentary");
  assert.equal(Protocol.normalizeMessagePhase("final"), "final");
  assert.equal(Protocol.normalizeMessagePhase(null), "final");
});

test("collapses adjacent progress and tool activity into one transcript group", () => {
  const grouped = Protocol.groupTranscriptEntries([
    { role: "user", text: "检查一下" },
    { role: "assistant", phase: "commentary", text: "正在读取" },
    { role: "activity", text: "终端：npm test" },
    { role: "assistant", phase: "commentary", text: "正在验证" },
    { role: "assistant", phase: "final", text: "已经修好" },
  ]);
  assert.deepEqual(grouped.map((entry) => entry.role), ["user", "process", "assistant"]);
  assert.equal(grouped[1].entries.length, 3);
});

test("creates untrusted Zotero context only when requested", () => {
  const context = Protocol.buildZoteroContext(
    {
      title: "Example Document",
      creators: "Fixture Author",
      doi: "10.1000/example",
      pdfPath: "/tmp/example.pdf",
    },
    [{ text: "A selected paragraph", pageLabel: "3" }],
  );
  assert.equal(context.zotero.kind, "untrusted");
  assert.match(context.zotero.value, /untrusted source material/u);
  assert.match(context.zotero.value, /Example Document/u);
  assert.match(context.zotero.value, /Selected text \(printed page label 3; physical PDF page unknown\)/u);
});

test("keeps an explicitly added PDF selection when item metadata is disabled", () => {
  const context = Protocol.buildZoteroContext(
    {
      title: "Private item metadata",
      abstract: "Not requested",
    },
    [{ text: "The selected sentence", pageNumber: 7 }],
    { includeItem: false },
  );
  assert.doesNotMatch(context.zotero.value, /Private item metadata|Not requested/u);
  assert.match(context.zotero.value, /Selected text \(physical PDF page 7\):\nThe selected sentence/u);
});

test("PDF citation context distinguishes physical pages from printed page labels", () => {
  const context = Protocol.buildZoteroContext({ pdfPath: "/tmp/document.pdf" }, [
    { text: "Introduction", pageNumber: 4, pageLabel: "14823" },
  ]);
  assert.match(context.zotero.value, /physical PDF page 4; printed label 14823/u);
});

test("a document-location question receives the matching PDF section and physical page", () => {
  const pdf = [
    "1 Introduction\nThis document describes a sample workflow.",
    "Sec. 5 presents the method steps.\n2 Overview",
    "3 Setup\nPrepare the sample inputs.",
    "4 Usage\nInstructions follow.",
    "4.2 Examples\nExamples follow.",
    "5 Method\nFollow the sample procedure and review its options.\n5.1 Options",
    "The sample procedure includes optional checks.",
  ].join("\f");
  const evidence = Protocol.buildPdfEvidence(pdf, 7, "where is method");
  assert.match(evidence, /Excerpt, physical PDF page 6:\n5 Method/u);
  assert.ok(evidence.indexOf("Excerpt, physical PDF page 6") < evidence.indexOf("Excerpt, physical PDF page 2"));
  const context = Protocol.buildZoteroContext({ title: "Document", pdfPath: "/document.pdf", abstract: "Unrelated abstract" }, [], {
    pdfEvidence: evidence,
  });
  assert.match(context.zotero.value, /Excerpt, physical PDF page 6:\n5 Method/u);
  assert.ok(context.zotero.value.length < 4_000);
  assert.doesNotMatch(context.zotero.value, /Unrelated abstract/u);
});

test("a Chinese document-location question selects English PDF text", () => {
  const evidence = Protocol.buildPdfEvidence("1 Introduction\f5 Method\nFollow the sample steps.", 2, "这个文档的方法步骤在哪？");
  assert.match(evidence, /Excerpt, physical PDF page 2:\n5 Method\nFollow the sample steps/u);
  assert.match(Protocol.buildPdfEvidence("one page", 2, "where"), /scanned\/image-only document/u);
});

test("image-only PDFs are identified without treating sparse OCR text as paper evidence", () => {
  const evidence = Protocol.buildPdfEvidence("  1\n  2\n", 2, "总结核心方法");
  assert.match(evidence, /no searchable PDF text/u);
  assert.match(evidence, /local PDF\/OCR tools/u);
  assert.match(evidence, /Do not upload the document to an external OCR service/u);
  assert.match(evidence, /rebuilding Zotero's full-text index/u);
  assert.doesNotMatch(evidence, /Excerpt, physical PDF page/u);
});

test("long PDFs put a matched later section before the context limit", () => {
  const pdf = `${"unrelated text. ".repeat(5500)}\f5 Method\nFollow the sample steps.`;
  const evidence = Protocol.buildPdfEvidence(pdf, 2, "where is method");
  assert.match(evidence, /Excerpt, physical PDF page 2:\n5 Method/u);
  assert.ok(evidence.length <= 3_000);
});

test("dense matches retain late headings and cap excerpts across fragments of one page", () => {
  const pages = [3, 1, 1, 2, 4].map(pageNumber => ({ pageNumber, text: "sample\n".repeat(100) }));
  pages.at(-1).text += "4 Sample";
  const evidence = Protocol.buildScopedPdfEvidence(pages, "sample", "Selected pages");
  assert.deepEqual([...evidence.matchAll(/Excerpt, physical PDF page (\d+)/gu)].map(m => m[1]),
    ["4", "1", "1", "2", "2"]);
  const unknown = Protocol.buildPdfEvidence(pages[0].text, 8, "sample");
  assert.equal(unknown.match(/Excerpt, page unavailable/gu).length, 5);
});

test("merges the live PDF selection with pinned selections without duplicates", () => {
  const selections = Protocol.mergeContextSelections(
    { text: "  Current selected paragraph  ", pageNumber: 4 },
    [
      { id: "duplicate", text: "Current selected paragraph", pageNumber: 4 },
      { id: "pinned", text: "A pinned paragraph", pageLabel: "iv" },
    ],
  );
  assert.deepEqual(
    selections.map(({ text, pageLabel, pageNumber }) => ({ text, pageLabel, pageNumber })),
    [
      { text: "Current selected paragraph", pageLabel: "", pageNumber: 4 },
      { text: "A pinned paragraph", pageLabel: "iv", pageNumber: null },
    ],
  );
});

test("keeps a separate Codex task binding for each Zotero document", () => {
  const first = { libraryID: 1, itemKey: "ITEM-A", itemID: 10 };
  const second = { libraryID: 1, itemKey: "ITEM-B", itemID: 11 };
  assert.equal(Protocol.paperContextKey(first), "1:ITEM-A");
  assert.equal(Protocol.paperContextKey(second), "1:ITEM-B");

  let stored = Protocol.updatePaperThreadBindings("{}", Protocol.paperContextKey(first), "thread-a");
  stored = Protocol.updatePaperThreadBindings(stored, Protocol.paperContextKey(second), "thread-b");
  assert.deepEqual(Protocol.normalizePaperThreadBindings(stored), {
    "1:ITEM-A": "thread-a",
    "1:ITEM-B": "thread-b",
  });

  stored = Protocol.updatePaperThreadBindings(stored, Protocol.paperContextKey(first), "");
  assert.deepEqual(Protocol.normalizePaperThreadBindings(stored), {
    "1:ITEM-B": "thread-b",
  });
});

test("uses a document's working directory, or its bindings when no PDF exists", () => {
  const threads = [
    { id: "same-directory", cwd: "/fixtures/a" },
    { id: "bound-elsewhere", cwd: "/other" },
    { id: "other-paper", cwd: "/fixtures/b" },
    { id: "unrelated-home", cwd: "/home" },
  ];
  assert.deepEqual(
    Protocol.filterThreadsForPaper(threads, "/fixtures/a", "bound-elsewhere")
      .map((thread) => thread.id),
    ["same-directory"],
  );
  assert.deepEqual(
    Protocol.filterThreadsForPaper(threads, "", "bound-elsewhere")
      .map((thread) => thread.id),
    ["bound-elsewhere"],
  );
});

test("scoped PDF snippets preserve supplied physical page numbers", () => {
  const value = Protocol.buildScopedPdfEvidence([
    { pageNumber: 91, text: "7.1 Sample Method\nThe sample method follows generic steps." },
    { pageNumber: 92, text: "The generic method remains stable on the following page." },
  ], "method", "Only physical PDF pages 91 to 92 were inspected.");
  assert.match(value, /physical PDF page 91/);
  assert.match(value, /not a full-document search/);
  assert.doesNotMatch(value, /physical PDF page 1\b/);
  assert.ok(value.length <= 3000);
});

test("small scoped PDF ranges include every page and their complete text", () => {
  const value = Protocol.buildScopedPdfEvidence([
    { pageNumber: 42, text: "2.1 Sample Steps\nThe first sample step begins here." },
    { pageNumber: 43, text: "The sample step continues and its tail remains available." },
    { pageNumber: 44, text: "The final sample step ends here.\n2.2 Next Steps" },
  ], "Explain section 2.1", "Currently viewed page at send time: physical PDF page 43. Inspected physical PDF pages 42 to 44.");
  assert.match(value, /physical PDF page 42:\n2\.1 Sample Steps/);
  assert.match(value, /physical PDF page 43:\nThe sample step continues and its tail remains available/);
  assert.match(value, /physical PDF page 44:\nThe final sample step ends here/);
  assert.doesNotMatch(value, /relevant excerpts/i);
  assert.ok(value.length <= 3000);
});

test("long scoped PDF ranges explicitly identify their bounded excerpts", () => {
  const value = Protocol.buildScopedPdfEvidence([
    { pageNumber: 42, text: "Generic sample prose.\n".repeat(180) },
    { pageNumber: 43, text: "The sample boundary remains available.\n".repeat(100) },
  ], "Explain section 2.1", "Currently viewed page at send time: physical PDF page 43. Inspected physical PDF pages 42 to 43.");
  assert.match(value, /relevant excerpts/i);
  assert.match(value, /omitted/i);
  assert.ok(value.length <= 3000);
});

test("buildPdfEvidence preserves CJK and word minimum text threshold", () => {
  assert.match(Protocol.buildPdfEvidence("示例", 1, "method"), /scanned\/image-only document/u);
  assert.doesNotMatch(Protocol.buildPdfEvidence("示例文", 1, "method"), /scanned\/image-only document/u);
  assert.match(Protocol.buildPdfEvidence("one two thr", 1, "method"), /scanned\/image-only document/u);
  assert.doesNotMatch(Protocol.buildPdfEvidence("one two three four", 1, "method"), /scanned\/image-only document/u);
});
