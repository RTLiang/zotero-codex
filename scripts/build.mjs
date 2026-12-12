#!/usr/bin/env node

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const projectRoot = resolve(import.meta.dirname, "..");
const manifest = JSON.parse(readFileSync(resolve(projectRoot, "manifest.json"), "utf8"));
const outputDirectory = resolve(projectRoot, "dist");
const output = resolve(outputDirectory, `zotero-codex-sidebar-${manifest.version}.xpi`);

const compiled = spawnSync(process.execPath, [resolve(projectRoot, "scripts/compile.mjs")], {
  cwd: projectRoot,
  stdio: "inherit",
});
if (compiled.status !== 0) process.exit(compiled.status || 1);

mkdirSync(outputDirectory, { recursive: true });
// Package only current TypeScript outputs and the hand-written runtime files.
const compiledScripts = readdirSync(resolve(projectRoot, "src"))
  .filter(name => name.endsWith(".ts") && !name.endsWith(".d.ts"))
  .map(name => "content/" + name.slice(0, -3) + ".js");

const zip = spawnSync(
  "zip",
  [
    "-r",
    "-X",
    "-q",
    "-",
    "_locales",
    "manifest.json",
    "bootstrap.js",
    "prefs.js",
    ...compiledScripts,
    "content/sidebar.js", "content/markdown.js", "content/preferences.js",
    "content/preferences.xhtml", "content/icon.svg", "content/style.css", "content/vendor",
    "locale",
    "LICENSE",
  ],
  { cwd: projectRoot, maxBuffer: 64 * 1024 * 1024 },
);

if (zip.status !== 0) {
  process.stderr.write(zip.stderr || String(zip.error));
  process.exit(zip.status || 1);
}

writeFileSync(output, zip.stdout);
console.log(output);
