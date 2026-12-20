import { test } from "node:test";
import assert from "node:assert/strict";
import { QUICK_TOGGLES, isToggleOn, setToggle } from "../lib/quick-toggles.js";
import { RULES, defaultModes } from "../lib/rules.js";
import { analyze, cleanText } from "../lib/analyzer.js";

const byId = Object.fromEntries(QUICK_TOGGLES.map((t) => [t.id, t]));
const { quotes, dashes, emoji } = byId;
const SAMPLE = "“Launch” — it’s live 🚀 2019–2024 ✅";

test("toggles exist and reference real rules", () => {
  assert.deepEqual(Object.keys(byId), ["quotes", "dashes", "emoji"]);
  const ruleIds = new Set(RULES.map((r) => r.id));
  for (const t of QUICK_TOGGLES) {
    assert.ok(t.label && t.example);
    for (const id of t.rules) assert.ok(ruleIds.has(id), `${t.id}: unknown rule ${id}`);
  }
});

test("default state: quotes and dashes on, emoji off", () => {
  const modes = defaultModes();
  assert.equal(isToggleOn(modes, quotes), true);
  assert.equal(isToggleOn(modes, dashes), true);
  assert.equal(isToggleOn(modes, emoji), false);
});

test("setToggle does not mutate its input", () => {
  const modes = defaultModes();
  const before = { ...modes };
  setToggle(modes, emoji, true);
  assert.deepEqual(modes, before);
});

test("setToggle switches every rule in the group", () => {
  const off = setToggle(defaultModes(), quotes, false);
  assert.equal(off["double-quotes"], "highlight");
  assert.equal(off["single-quotes"], "highlight");
  assert.equal(isToggleOn(off, quotes), false);
  assert.equal(isToggleOn(setToggle(off, quotes, true), quotes), true);
});

test("a partially enabled group counts as off", () => {
  const modes = { ...defaultModes(), "single-quotes": "highlight" };
  assert.equal(isToggleOn(modes, quotes), false);
});

test("quotes toggle: curly quotes straightened when on, kept (but highlighted) when off", () => {
  const on = defaultModes();
  const off = setToggle(on, quotes, false);
  assert.equal(cleanText("“Hi” it’s ‘me’", on), "\"Hi\" it's 'me'");
  assert.equal(cleanText("“Hi” it’s ‘me’", off), "“Hi” it’s ‘me’");
  assert.ok(analyze("“Hi”", off).every((s) => s.mode === "highlight"));
});

test("dashes toggle: em and en dashes become hyphens when on, kept when off", () => {
  const on = defaultModes();
  const off = setToggle(on, dashes, false);
  assert.equal(cleanText("a—b and 1–2", on), "a - b and 1-2");
  assert.equal(cleanText("a—b and 1–2", off), "a—b and 1–2");
});

test("emoji toggle: emoji removed when on, untouched and not highlighted when off", () => {
  const off = defaultModes();
  const on = setToggle(off, emoji, true);
  assert.equal(cleanText("🚀 Ship it ✅", on), "Ship it");
  assert.equal(cleanText("🚀 Ship it ✅", off), "🚀 Ship it ✅");
  assert.deepEqual(analyze("🚀 Ship it ✅", off), []);
});

test("all three toggles combined", () => {
  let modes = defaultModes();
  modes = setToggle(modes, emoji, true);
  assert.equal(cleanText(SAMPLE, modes), "\"Launch\" - it's live 2019-2024");
  modes = setToggle(setToggle(setToggle(modes, quotes, false), dashes, false), emoji, false);
  assert.equal(cleanText(SAMPLE, modes), SAMPLE);
});
