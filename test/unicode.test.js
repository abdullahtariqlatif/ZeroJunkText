import { test } from "node:test";
import assert from "node:assert/strict";
import {
  badgeLabel,
  charAbbr,
  charName,
  codePoints,
  decodeTagText,
  describeRun,
  nextCodePoint,
  prevCodePoint,
  toHex,
  visualizeWhitespace,
} from "../lib/unicode.js";

test("toHex pads to four digits", () => {
  assert.equal(toHex(0xa0), "U+00A0");
  assert.equal(toHex(0x1f600), "U+1F600");
});

test("charName and charAbbr", () => {
  assert.equal(charName(0x200b), "ZERO WIDTH SPACE");
  assert.equal(charAbbr(0x200b), "ZWSP");
  assert.equal(charName(0xfe0f), "VARIATION SELECTOR-16");
  assert.equal(charAbbr(0xe0100), "VS17");
  assert.equal(charName(0xe0041), "TAG CHARACTER");
  assert.equal(charName(0x07), "CONTROL CHARACTER");
  assert.equal(charAbbr(0x07), "U+0007");
});

test("badgeLabel for single, repeated and mixed runs", () => {
  assert.equal(badgeLabel("\u200B"), "ZWSP");
  assert.equal(badgeLabel("\u200B\u200B\u200B"), "ZWSP×3");
  assert.equal(badgeLabel("\u200B\u2060"), "ZWSP WJ");
  assert.equal(badgeLabel("\uFE01\uFE02\u{E0100}"), "VS×3");
  assert.equal(badgeLabel("\u{E0041}\u{E0042}"), "TAG×2");
  assert.equal(badgeLabel("\u0001\u0002\u0003\u0004\u0005\u0006"), "U+0001 U+0002 U+0003 U+0004 …+2");
  assert.equal(badgeLabel(""), "");
});

test("describeRun lists distinct characters with counts", () => {
  assert.equal(describeRun("\u00A0\u00A0\u200B"), "U+00A0 NO-BREAK SPACE ×2\nU+200B ZERO WIDTH SPACE");
});

test("decodeTagText reveals hidden ASCII", () => {
  const hidden = [..."ignore"].map((c) => String.fromCodePoint(0xe0000 + c.charCodeAt(0))).join("");
  assert.equal(decodeTagText(hidden + "\u{E007F}"), "ignore");
});

test("visualizeWhitespace keeps real newlines", () => {
  assert.equal(visualizeWhitespace(" \t\n\u00A0"), "·→↵\n°");
});

test("code point helpers are surrogate-aware", () => {
  const s = "a😀b";
  assert.deepEqual(codePoints(s), [0x61, 0x1f600, 0x62]);
  assert.equal(prevCodePoint(s, 3), 0x1f600);
  assert.equal(prevCodePoint(s, 1), 0x61);
  assert.equal(prevCodePoint(s, 0), undefined);
  assert.equal(nextCodePoint(s, 1), 0x1f600);
  assert.equal(nextCodePoint(s, 4), undefined);
});
