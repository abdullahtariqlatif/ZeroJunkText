// Each detection rule, tested in isolation (all other rules off).

import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, cleanText } from "../lib/analyzer.js";
import { RULES, CATEGORIES, MODES } from "../lib/rules.js";
import { only } from "./helpers.js";

// [ruleId, input, expected cleaned output]
const CASES = [
  // Invisible & unusual
  ["zero-width", "a\u200Bb\u2060c\u180Ed", "abcd"],
  ["zero-width", "run\u200B\u200B\u200Bof", "runof"],
  ["bom", "\uFEFFHello", "Hello"],
  ["joiners", "plain\u200Dtext and\u200Cmore", "plaintext andmore"],
  ["unusual-spaces", "a\u00A0b\u2009c\u202Fd\u2003e", "a b c d e"],
  ["ideographic-space", "全角\u3000スペース", "全角 スペース"],
  ["unusual-line-breaks", "one\u2028two\u2029three\u0085four\u000Bfive\u000Csix", "one\ntwo\n\nthree\nfour\nfive\nsix"],
  ["control-chars", "bell\u0007 esc\u001B del\u007F c1\u0090", "bell esc del c1"],
  ["soft-hyphen", "hyphen\u00ADation", "hyphenation"],
  ["bidi-controls", "abc\u202Edcba\u202C \u2066iso\u2069", "abcdcba iso"],
  ["direction-marks", "a\u200Eb\u200Fc\u061Cd", "abcd"],
  ["variation-selectors", "a\uFE0F", "a"],
  ["variation-selectors", "x\u{E0100}\u{E0101}", "x"],
  ["tag-characters", "hi\u{E0068}\u{E0069}!", "hi!"],
  ["other-invisible", "a\u2062b\u3164c\u2800d\uFFFCe\u034Ff", "abcdef"],
  ["replacement-char", "bad\uFFFDbyte", "badbyte"],

  // AI / formatting artifacts
  ["trailing-whitespace", "line one   \nline two\t\nthree", "line one\nline two\nthree"],
  ["trailing-whitespace", "end \u00A0\uFEFF", "end\uFEFF"],
  ["excess-blank-lines", "a\n\n\n\nb\n\nc", "a\n\nb\n\nc"],
  ["excess-blank-lines", "a\n  \n\t\n\nb", "a\n\nb"],
  ["separator-lines", "above\n---\nbelow", "above\n\nbelow"],
  ["separator-lines", "a\n═══════\nb\n* * *\nc\n———\nd", "a\n\nb\n\nc\n\nd"],
  ["markdown-headings", "# Title\n### Sub heading\ntext", "Title\nSub heading\ntext"],
  ["markdown-bold", "a **bold** and __also__ here", "a bold and also here"],
  ["bullets", "• one\n  ◦ two\n\t▪ three", "- one\n  - two\n\t- three"],
  ["em-dash", "word—word", "word - word"],
  ["em-dash", "word — word", "word - word"],
  ["em-dash", "— Quote author", "- Quote author"],
  ["em-dash", "trailing —", "trailing -"],
  ["en-dash", "2019–2024", "2019-2024"],
  ["double-quotes", "“quoted” „low‟", '"quoted" "low"'],
  ["single-quotes", "it’s ‘fine’", "it's 'fine'"],
  ["ellipsis", "wait…", "wait..."],
  ["fancy-letters", "𝐁𝐨𝐥𝐝 and 𝘪𝘵𝘢𝘭𝘪𝘤", "Bold and italic"],
  ["arrows", "a → b ← c ⇒ d", "a -> b <- c => d"],
  ["multiple-spaces", "too   many  spaces", "too many spaces"],
  ["emoji", "🚀 Launch ✅ done", "Launch done"],
  ["emoji", "Done ✅", "Done"],
  ["emoji", "Done ✅.", "Done."],
  ["emoji", "  ✨ indented stays indented", "  indented stays indented"],
  ["emoji", "line 🎉\nnext 🔥 line", "line\nnext line"],
  ["emoji", "✅ ✨ 🎉 run", "run"],
  ["emoji", "flags 🇺🇸 🇬🇧 🇪🇺 ok", "flags ok"],
  ["emoji", "scotland 🏴\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F} ok", "scotland ok"],
  ["emoji", "keycap 1️⃣ ok", "keycap ok"],
  ["emoji", "family 👨\u200D👩\u200D👧 ok", "family ok"],
  ["emoji", "skin 👍🏽 ☝🏽 ok", "skin ok"],
  ["emoji", "heart ❤️ ok", "heart ok"],
  ["emoji", "flag 🏳️\u200D⚧️ ok", "flag ok"],
  ["emoji", "symbols © ® ™ → ✓ ★ ❤ 1 # * stay", "symbols © ® ™ → ✓ ★ ❤ 1 # * stay"],
  ["emoji", "中文 Привет café", "中文 Привет café"],
];

for (const [id, input, expected] of CASES) {
  test(`${id}: ${JSON.stringify(input)}`, () => {
    assert.equal(cleanText(input, only(id)), expected);
  });
}

test("every rule has a test case", () => {
  const tested = new Set(CASES.map((c) => c[0]));
  for (const rule of RULES) assert.ok(tested.has(rule.id), `no test for rule "${rule.id}"`);
});

test("rules are well formed", () => {
  const ids = new Set();
  for (const rule of RULES) {
    assert.ok(!ids.has(rule.id), `duplicate id ${rule.id}`);
    ids.add(rule.id);
    assert.ok(rule.category in CATEGORIES, `${rule.id}: bad category`);
    assert.ok(MODES.includes(rule.defaultMode), `${rule.id}: bad defaultMode`);
    assert.ok(rule.pattern.global, `${rule.id}: pattern must be global`);
    assert.ok(rule.label && rule.description, `${rule.id}: needs label and description`);
    assert.ok(["badge", "space", "whitespace", "glyph"].includes(rule.display), `${rule.id}: bad display`);
  }
});

// ── Things that must NOT be flagged ─────────────────────────────────────────

const LEGIT = {
  "emoji ZWJ family": "👨\u200D👩\u200D👧",
  "emoji with VS16": "❤\uFE0F ☺\uFE0F",
  "keycap emoji": "1\uFE0F\u20E3",
  "skin tone emoji": "👍🏽",
  "subdivision flag (tag chars)": "🏴\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}",
  "Persian ZWNJ": "می\u200Cخواهم",
  "Hindi ZWJ": "क्\u200Dष",
  "CJK ideographic variation": "葛\u{E0100}",
  "plain ASCII prose": "Hello, world! It's 3 - 4 \"quotes\" (ok) [x] {y} @#$%^&*_+=~`|\\/<>?",
  "accented letters": "café naïve Ångström Ærø",
  "other scripts": "Привет 你好 مرحبا שלום नमस्ते",
  "tabs and indentation": "\tindented\n    four spaces\n\t\tdouble tab",
  "windows line endings": "line one\r\nline two\r\n",
  "markdown italics and lists": "*italic* and - list\n1. numbered",
  "snake_case identifiers": "my__var__name and __init__ok",
  "math symbols": "x² ≤ y ± 3 × 4 ÷ 2 ≈ π",
  "currency and marks": "€5 £3 ¥7 © ® ™ §",
  "french guillemets": "« bonjour »",
  "hashtag": "#hashtag and #1 priority",
};

for (const [name, text] of Object.entries(LEGIT)) {
  test(`not flagged with default rules: ${name}`, () => {
    const spans = analyze(text);
    assert.deepEqual(
      spans.map((s) => `${s.ruleId}:${JSON.stringify(s.original)}`),
      [],
      "expected no detections",
    );
    assert.equal(cleanText(text), text);
  });
}

test("stray VS after an emoji: first one kept, the run after it flagged", () => {
  const text = "😀\uFE0F\uFE01\uFE02\uFE03";
  assert.equal(cleanText(text, only("variation-selectors")), "😀\uFE0F");
});

test("ZWJ between Latin letters flagged, but kept next to emoji", () => {
  assert.equal(cleanText("ab\u200Dcd 👩\u200D💻", only("joiners")), "abcd 👩\u200D💻");
});

test("em dash inside a decorative line is handled by the separator rule", () => {
  const spans = analyze("x\n————\ny");
  assert.deepEqual(spans.map((s) => s.ruleId), ["separator-lines"]);
});
