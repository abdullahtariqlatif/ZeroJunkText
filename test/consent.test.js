import { test } from "node:test";
import assert from "node:assert/strict";
import { CONSENT_KEY, hasPrivacySignal, initialConsent, readConsent, writeConsent } from "../lib/consent.js";

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => (data[k] = String(v)),
  };
}

const throwingStorage = {
  getItem() {
    throw new Error("blocked");
  },
  setItem() {
    throw new Error("blocked");
  },
};

test("no stored choice and no privacy signal → ask (null)", () => {
  assert.equal(initialConsent(memoryStorage(), {}), null);
});

test("stored choice is respected", () => {
  assert.equal(initialConsent(memoryStorage({ [CONSENT_KEY]: "granted" }), {}), "granted");
  assert.equal(initialConsent(memoryStorage({ [CONSENT_KEY]: "denied" }), {}), "denied");
});

test("Global Privacy Control and Do Not Track default to denied", () => {
  assert.equal(hasPrivacySignal({ globalPrivacyControl: true }), true);
  assert.equal(hasPrivacySignal({ doNotTrack: "1" }), true);
  assert.equal(hasPrivacySignal({ doNotTrack: "0" }), false);
  assert.equal(hasPrivacySignal(undefined), false);
  assert.equal(initialConsent(memoryStorage(), { globalPrivacyControl: true }), "denied");
});

test("an explicit opt-in overrides a privacy signal", () => {
  assert.equal(initialConsent(memoryStorage({ [CONSENT_KEY]: "granted" }), { doNotTrack: "1" }), "granted");
});

test("garbage values are ignored", () => {
  assert.equal(readConsent(memoryStorage({ [CONSENT_KEY]: "yes please" })), null);
});

test("writeConsent stores only the choice, under one key", () => {
  const storage = memoryStorage();
  assert.equal(writeConsent(storage, "granted"), true);
  assert.deepEqual(storage.data, { [CONSENT_KEY]: "granted" });
  writeConsent(storage, "denied");
  assert.deepEqual(storage.data, { [CONSENT_KEY]: "denied" });
  assert.throws(() => writeConsent(storage, "some text"));
});

test("blocked storage fails safely", () => {
  assert.equal(readConsent(throwingStorage), null);
  assert.equal(writeConsent(throwingStorage, "granted"), false);
  assert.equal(initialConsent(throwingStorage, {}), null);
  assert.equal(readConsent(undefined), null);
});
