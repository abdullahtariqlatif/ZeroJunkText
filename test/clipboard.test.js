import { test } from "node:test";
import assert from "node:assert/strict";
import { copyText } from "../lib/clipboard.js";

const TEXT = "Para one\n\n    indented\n\ttabbed  two spaces\n";

function fakeDocument({ execResult = true } = {}) {
  const doc = {
    appended: [],
    copied: null,
    body: {
      appendChild: (el) => doc.appended.push(el),
      removeChild: (el) => (doc.appended = doc.appended.filter((e) => e !== el)),
    },
    createElement: () => {
      const el = { value: "", style: {}, setAttribute() {}, select() {}, setSelectionRange() {} };
      return el;
    },
    execCommand(cmd) {
      if (cmd === "copy") doc.copied = doc.appended[0]?.value ?? null;
      return execResult;
    },
  };
  return doc;
}

test("uses the async Clipboard API with the exact plain text", async () => {
  let written = null;
  const env = { isSecureContext: true, navigator: { clipboard: { writeText: async (t) => (written = t) } } };
  assert.equal(await copyText(TEXT, env), true);
  assert.equal(written, TEXT);
});

test("falls back to execCommand when the Clipboard API rejects", async () => {
  const doc = fakeDocument();
  const env = {
    isSecureContext: true,
    navigator: { clipboard: { writeText: async () => Promise.reject(new Error("denied")) } },
    document: doc,
  };
  assert.equal(await copyText(TEXT, env), true);
  assert.equal(doc.copied, TEXT, "newlines, tabs and spaces preserved");
  assert.equal(doc.appended.length, 0, "temporary textarea removed");
});

test("falls back when not in a secure context", async () => {
  const doc = fakeDocument();
  let apiCalled = false;
  const env = { isSecureContext: false, navigator: { clipboard: { writeText: async () => (apiCalled = true) } }, document: doc };
  assert.equal(await copyText(TEXT, env), true);
  assert.equal(apiCalled, false);
  assert.equal(doc.copied, TEXT);
});

test("reports failure when nothing works", async () => {
  assert.equal(await copyText(TEXT, { document: fakeDocument({ execResult: false }) }), false);
  assert.equal(await copyText(TEXT, {}), false);
});
