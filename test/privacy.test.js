// Guard rails: the app source must not persist or transmit user text.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SOURCE_DIRS = ["app", "components", "lib", "netlify"];

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(jsx?|mjs)$/.test(name) ? [path] : [];
  });
}

// [pattern, description, files allowed to use it (relative to repo root)]
const FORBIDDEN = [
  // Only the consent banner may touch localStorage, and only to remember the
  // visitor's analytics choice (see the dedicated test below).
  [/localStorage/, "localStorage", ["components/ConsentManager.jsx"]],
  [/sessionStorage/, "sessionStorage"],
  [/indexedDB/, "indexedDB"],
  [/document\.cookie/, "cookies"],
  // Only the server-side stats relay (a Netlify Edge Function, never shipped
  // to the browser) may make network requests, to two fixed Umami URLs.
  [/\bfetch\s*\(/, "fetch()", ["lib/stats-proxy.js"]],
  [/XMLHttpRequest/, "XMLHttpRequest"],
  [/sendBeacon/, "sendBeacon"],
  [/new\s+WebSocket/, "WebSocket"],
  [/EventSource/, "EventSource"],
  // External URLs only in the analytics defaults and the site config (links
  // to the repo and to providers' privacy policies).
  [/https?:\/\//, "external URL", ["lib/analytics.js", "lib/site.js"]],
];

const files = SOURCE_DIRS.flatMap((d) => sourceFiles(join(ROOT, d)));

test("found source files to scan", () => {
  assert.ok(files.length >= 5);
});

for (const file of files) {
  const rel = file.slice(ROOT.length);
  test(`no persistence or network calls in ${rel}`, () => {
    // Ignore comments, which may legitimately mention these APIs.
    const src = readFileSync(file, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:])\/\/.*$/gm, "$1");
    for (const [re, what, allowed = []] of FORBIDDEN) {
      if (allowed.includes(rel)) continue;
      assert.ok(!re.test(src), `${what} found`);
    }
  });
}

test("localStorage is only used through the consent helpers", () => {
  const src = readFileSync(join(ROOT, "components/ConsentManager.jsx"), "utf8");
  assert.ok(!/localStorage\.(setItem|getItem|removeItem|clear)|localStorage\[/.test(src), "direct storage access");
  for (const m of src.matchAll(/window\.localStorage/g)) {
    const before = src.slice(Math.max(0, m.index - 20), m.index);
    assert.match(before, /(initialConsent|writeConsent)\($/, "localStorage passed to something other than consent helpers");
  }
});

// Text may only reach a track() call as a length (which sizeBucket() then
// coarsens). Anything else that mentions the text is a failure.
export function leaksText(call) {
  const withoutLengths = call.replace(/\b(cleaned|text|deferredText)\.length\b/g, "").replace(/getData\("text"\)\?\.length/g, "");
  return /\b(text|cleaned|deferredText|EXAMPLE|getData)\b/.test(withoutLengths);
}

test("leaksText detector works", () => {
  assert.equal(leaksText(`track("copy", { size: sizeBucket(cleaned.length), ok });`), false);
  assert.equal(leaksText(`track("paste", { size: sizeBucket(e.clipboardData?.getData("text")?.length ?? 0) });`), false);
  assert.equal(leaksText(`track("copy", { value: cleaned });`), true);
  assert.equal(leaksText(`track("paste", { t: e.clipboardData.getData("text") });`), true);
  assert.equal(leaksText(`track("x", { t: text.slice(0, 5) });`), true);
});

test("the text being cleaned is never passed to analytics", () => {
  const src = readFileSync(join(ROOT, "components/TextCleaner.jsx"), "utf8");
  const calls = [...src.matchAll(/track\([^;]*\);/g)].map((m) => m[0]);
  assert.ok(calls.length >= 5, "expected to find the track() calls");
  for (const call of calls) assert.ok(!leaksText(call), call);
});

test("consent is only recorded from real (trusted) clicks", () => {
  const src = readFileSync(join(ROOT, "components/ConsentManager.jsx"), "utf8");
  assert.match(src, /if \(!event\?\.isTrusted\) return;/);
  assert.ok(!/choose\("(granted|denied)"\)/.test(src), "choose() must receive the click event");
});

test("browser code never imports the server-side relay", () => {
  for (const file of files.filter((f) => !f.includes("/netlify/"))) {
    assert.ok(!/(from|import)\s*\(?\s*["'][^"']*stats-proxy/.test(readFileSync(file, "utf8")), file.slice(ROOT.length));
  }
});

test("production build ships a restrictive Content-Security-Policy", () => {
  const layout = readFileSync(join(ROOT, "app/layout.jsx"), "utf8");
  assert.match(layout, /Content-Security-Policy/);
  assert.match(layout, /buildCsp\(/);
});

test("only the expected runtime dependencies are declared", () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  assert.deepEqual(Object.keys(pkg.dependencies).sort(), ["next", "react", "react-dom"]);
  assert.equal(pkg.devDependencies, undefined);
});
