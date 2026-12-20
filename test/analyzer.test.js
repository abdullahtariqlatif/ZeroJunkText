// The engine: span resolution, modes, structure preservation, rendering data.

import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, clean, cleanText, segments, summarize } from "../lib/analyzer.js";
import { defaultModes } from "../lib/rules.js";
import { all, only } from "./helpers.js";

test("empty input", () => {
  assert.deepEqual(analyze(""), []);
  assert.equal(cleanText(""), "");
  assert.deepEqual(segments("", []), []);
});

test("preserves newlines, blank lines, indentation and tabs", () => {
  const input = [
    "First paragraph\u00A0line one",
    "line two\u200B",
    "",
    "",
    "Second paragraph",
    "    indented four",
    "\ttabbed",
    "\t\t  mixed indent“quoted”",
    "",
  ].join("\n");
  const out = cleanText(input);
  assert.equal(
    out,
    ["First paragraph line one", "line two", "", "", "Second paragraph", "    indented four", "\ttabbed", '\t\t  mixed indent"quoted"', ""].join("\n"),
  );
  assert.equal(out.split("\n").length, input.split("\n").length, "same number of lines");
});

test("never collapses text onto one line, even with every rule on", () => {
  const input = "a\n\nb\n  c\n\td\n";
  const out = cleanText(input, all("clean"));
  assert.ok(out.includes("\n"));
  assert.equal(out, input);
});

test("cleaning is idempotent with default rules", () => {
  const input =
    "## Title\n\nIt’s **great**—really…  \n• item\u00A0one\n    ◦ sub\u200Bitem\n───────\n\uFEFFend\u202E";
  const once = cleanText(input);
  assert.equal(cleanText(once), once);
  assert.deepEqual(
    analyze(once).filter((s) => s.mode === "clean"),
    [],
  );
});

test("highlight mode detects but keeps the text", () => {
  const input = "a\u00A0b “c”";
  const spans = analyze(input, all("highlight"));
  assert.equal(spans.length, 3);
  assert.ok(spans.every((s) => s.mode === "highlight"));
  assert.equal(clean(input, spans), input);
});

test("off mode neither detects nor cleans", () => {
  const input = "a\u00A0b “c”";
  assert.deepEqual(analyze(input, all("off")), []);
  assert.equal(cleanText(input, all("off")), input);
});

test("unknown rule ids in modes fall back to rule defaults", () => {
  assert.equal(cleanText("a\u200Bb", {}), "ab");
});

test("spans are sorted, non-overlapping and match the original text", () => {
  const input = "“Hi”—\u200B**x** … \u00A0\n# h\n---\n• a  \n";
  const spans = analyze(input, all("clean"));
  for (let i = 0; i < spans.length; i++) {
    const s = spans[i];
    assert.equal(input.slice(s.start, s.end), s.original);
    assert.ok(s.end > s.start);
    if (i > 0) assert.ok(s.start >= spans[i - 1].end, "overlap");
  }
});

test("earlier rules win overlapping matches", () => {
  // Trailing whitespace (first rule) claims the NBSP at the end of the line.
  const spans = analyze("word\u00A0\nnext");
  assert.deepEqual(spans.map((s) => s.ruleId), ["trailing-whitespace"]);
  assert.equal(cleanText("word\u00A0\nnext"), "word\nnext");
});

test("a highlight-only rule protects its characters from later rules", () => {
  const modes = { ...defaultModes(), "separator-lines": "highlight" };
  assert.equal(cleanText("a\n———\nb", modes), "a\n———\nb");
});

test("handles astral (surrogate pair) characters correctly", () => {
  const input = "𝐀\u200B😀\u{E0041}x";
  assert.equal(cleanText(input, only(["zero-width", "tag-characters"])), "𝐀😀x");
});

test("segments cover the whole text in order", () => {
  const input = "a\u200Bb “c” d";
  const spans = analyze(input);
  const segs = segments(input, spans);
  const rebuilt = segs.map((s) => (s.type === "text" ? s.text : s.span.original)).join("");
  assert.equal(rebuilt, input);
  assert.deepEqual(
    segs.map((s) => s.type),
    ["text", "span", "text", "span", "text", "span", "text"],
  );
});

test("summarize counts by rule, category and mode", () => {
  const spans = analyze("a\u200Bb\u200Fc “d”");
  const sum = summarize(spans);
  assert.equal(sum.total, 4);
  assert.deepEqual(sum.byCategory, { invisible: 2, ai: 2 });
  assert.equal(sum.byRule["double-quotes"], 2);
  assert.equal(sum.kept, 1); // direction mark is highlight-only by default
  assert.equal(sum.cleaned, 3);
});

test("large input stays fast", () => {
  const chunk = "Some “quoted” text—with\u00A0junk\u200B and normal words.\n    Indented line…\n\n";
  const big = chunk.repeat(5000); // ~400k characters
  const t0 = performance.now();
  const spans = analyze(big);
  const out = clean(big, spans);
  const ms = performance.now() - t0;
  assert.equal(out.split("\n").length, big.split("\n").length);
  assert.ok(ms < 2000, `took ${ms.toFixed(0)}ms`);
});
