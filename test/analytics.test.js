import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  EVENTS,
  UMAMI_DEFAULTS,
  beforeSend,
  createEngagementTimer,
  getAnalyticsConfig,
  isAnalyticsEnabled,
  loadAnalytics,
  sanitizeEvent,
  setAnalyticsEnabled,
  sizeBucket,
  stripUrl,
  track,
} from "../lib/analytics.js";

const ID = "2b5f3c1e-8a4d-4f6b-9c2e-1d3f5a7b9c0d";

beforeEach(() => setAnalyticsEnabled(false));

// ── Configuration ───────────────────────────────────────────────────────────

test("analytics is disabled unless a valid website id is configured", () => {
  assert.equal(getAnalyticsConfig({}), null);
  assert.equal(getAnalyticsConfig({ NEXT_PUBLIC_UMAMI_WEBSITE_ID: "" }), null);
  assert.equal(getAnalyticsConfig({ NEXT_PUBLIC_UMAMI_WEBSITE_ID: "not-a-uuid" }), null);
});

test("config uses Umami Cloud defaults", () => {
  assert.deepEqual(getAnalyticsConfig({ NEXT_PUBLIC_UMAMI_WEBSITE_ID: ` ${ID} ` }), {
    websiteId: ID,
    scriptUrl: UMAMI_DEFAULTS.scriptUrl,
    hostUrl: UMAMI_DEFAULTS.hostUrl,
    domains: "",
    proxy: false,
  });
});

test("proxy mode serves the tracker from our own domain", () => {
  const cfg = getAnalyticsConfig({
    NEXT_PUBLIC_UMAMI_WEBSITE_ID: ID,
    NEXT_PUBLIC_UMAMI_PROXY: "true",
    NEXT_PUBLIC_UMAMI_HOST_URL: "http://ignored-in-proxy-mode",
  });
  assert.equal(cfg.proxy, true);
  assert.equal(cfg.scriptUrl, "/zjt/s.js");
  assert.equal(cfg.hostUrl, "/zjt");
  assert.equal(getAnalyticsConfig({ NEXT_PUBLIC_UMAMI_WEBSITE_ID: ID, NEXT_PUBLIC_UMAMI_PROXY: "false" }).proxy, false);
});

test("config supports self-hosted Umami and rejects plain http", () => {
  const cfg = getAnalyticsConfig({
    NEXT_PUBLIC_UMAMI_WEBSITE_ID: ID,
    NEXT_PUBLIC_UMAMI_SCRIPT_URL: "https://stats.example.org/script.js",
    NEXT_PUBLIC_UMAMI_HOST_URL: "https://stats.example.org",
    NEXT_PUBLIC_UMAMI_DOMAINS: "zerojunktext.example",
  });
  assert.equal(cfg.hostUrl, "https://stats.example.org");
  assert.equal(cfg.domains, "zerojunktext.example");
  assert.throws(() => getAnalyticsConfig({ NEXT_PUBLIC_UMAMI_WEBSITE_ID: ID, NEXT_PUBLIC_UMAMI_HOST_URL: "http://x.org" }));
});

// ── Allowlist: text can never be sent ───────────────────────────────────────

test("sizeBucket never reveals exact lengths", () => {
  assert.equal(sizeBucket(0), "0");
  assert.equal(sizeBucket(undefined), "0");
  assert.equal(sizeBucket(57), "1-100");
  assert.equal(sizeBucket(1000), "101-1k");
  assert.equal(sizeBucket(5432), "1k-10k");
  assert.equal(sizeBucket(99999), "10k-100k");
  assert.equal(sizeBucket(1e7), "100k+");
});

test("sanitizeEvent keeps only allowlisted fields and values", () => {
  assert.deepEqual(sanitizeEvent("copy", { size: "1k-10k", ok: true }), { size: "1k-10k", ok: true });
  assert.deepEqual(sanitizeEvent("quick-toggle", { toggle: "emoji", on: false }), { toggle: "emoji", on: false });
  assert.deepEqual(sanitizeEvent("rule-change", { rule: "em-dash", mode: "highlight" }), { rule: "em-dash", mode: "highlight" });
  assert.deepEqual(sanitizeEvent("engaged", { seconds: 93.6 }), { seconds: 94 });
  assert.deepEqual(sanitizeEvent("engaged", { seconds: 1e9 }), { seconds: 21600 });
});

test("sanitizeEvent drops text, unknown fields and unknown events", () => {
  const secret = "my confidential pasted text";
  assert.deepEqual(sanitizeEvent("paste", { size: secret, text: secret }), {});
  assert.deepEqual(sanitizeEvent("copy", { size: "1-100", ok: "yes", cleaned: secret }), { size: "1-100" });
  assert.deepEqual(sanitizeEvent("rule-change", { rule: secret, mode: "clean" }), { mode: "clean" });
  assert.deepEqual(sanitizeEvent("engaged", { seconds: -5 }), {});
  assert.deepEqual(sanitizeEvent("engaged", { seconds: "60" }), {});
  assert.equal(sanitizeEvent("text", { value: secret }), null);
  assert.equal(sanitizeEvent("__proto__", {}), null);
  assert.equal(sanitizeEvent("toString", {}), null);
});

test("stripUrl removes query strings and hashes", () => {
  assert.equal(stripUrl("https://a.example/path?q=secret#frag"), "https://a.example/path");
  assert.equal(stripUrl("/privacy#x"), "/privacy");
  assert.equal(stripUrl(undefined), undefined);
});

// ── Consent gate ────────────────────────────────────────────────────────────

test("beforeSend blocks everything without consent", () => {
  assert.equal(isAnalyticsEnabled(), false);
  assert.equal(beforeSend("event", { url: "/" }), null);
  assert.equal(beforeSend("event", { name: "copy", data: { ok: true } }), null);
});

test("beforeSend passes page views and sanitized events with consent", () => {
  setAnalyticsEnabled(true);
  assert.deepEqual(beforeSend("event", { website: ID, url: "/?a=1", referrer: "https://r.example/?q=x" }), {
    website: ID,
    url: "/",
    referrer: "https://r.example/",
  });
  assert.deepEqual(beforeSend("event", { name: "copy", url: "/", data: { ok: true, text: "secret" } }), {
    name: "copy",
    url: "/",
    referrer: undefined,
    data: { ok: true },
  });
  assert.equal(beforeSend("event", { name: "custom-event", url: "/" }), null);
  assert.equal(beforeSend("identify", { data: { email: "x" } }), null);
  assert.equal(beforeSend("event", null), null);
});

test("withdrawing consent stops sending immediately", () => {
  setAnalyticsEnabled(true);
  assert.ok(beforeSend("event", { url: "/" }));
  setAnalyticsEnabled(false);
  assert.equal(beforeSend("event", { url: "/" }), null);
});

test("track is a no-op without consent and sanitizes with consent", () => {
  const calls = [];
  const win = { umami: { track: (name, data) => calls.push([name, data]) } };
  assert.equal(track("copy", { ok: true }, win), false);
  setAnalyticsEnabled(true);
  assert.equal(track("copy", { ok: true, text: "secret" }, win), true);
  assert.equal(track("unknown", {}, win), false);
  assert.equal(track("copy", { ok: true }, {}), false, "script not loaded yet");
  assert.deepEqual(calls, [["copy", { ok: true }]]);
});

// ── Script loading ──────────────────────────────────────────────────────────

function fakeDoc() {
  const nodes = [];
  return {
    nodes,
    getElementById: (id) => nodes.find((n) => n.id === id) ?? null,
    createElement: () => {
      const attrs = {};
      return { attrs, setAttribute: (k, v) => (attrs[k] = v) };
    },
    head: { appendChild: (n) => nodes.push(n) },
  };
}

test("loadAnalytics inserts one script with privacy options", () => {
  const doc = fakeDoc();
  const win = {};
  const cfg = getAnalyticsConfig({ NEXT_PUBLIC_UMAMI_WEBSITE_ID: ID });
  assert.equal(loadAnalytics(cfg, doc, win), true);
  assert.equal(loadAnalytics(cfg, doc, win), false, "only once");
  assert.equal(doc.nodes.length, 1);
  const s = doc.nodes[0];
  assert.equal(s.src, UMAMI_DEFAULTS.scriptUrl);
  assert.equal(s.attrs["data-website-id"], ID);
  assert.equal(s.attrs["data-host-url"], UMAMI_DEFAULTS.hostUrl);
  assert.equal(s.attrs["data-exclude-search"], "true");
  assert.equal(s.attrs["data-exclude-hash"], "true");
  assert.equal(win[s.attrs["data-before-send"]], beforeSend);
  assert.equal(s.attrs["data-errors"], undefined, "error reporting stays off");
  assert.equal(loadAnalytics(null, fakeDoc(), {}), false);
});

// ── Session time ────────────────────────────────────────────────────────────

test("engagement timer counts only visible time", () => {
  let t = 0;
  const timer = createEngagementTimer(() => t);
  timer.start();
  t = 30_000;
  timer.pause(); // tab hidden
  t = 500_000; // time in background is ignored
  timer.start();
  timer.start(); // double start is harmless
  t = 545_000;
  assert.equal(timer.seconds(), 75);
  timer.pause();
  timer.pause();
  assert.equal(timer.seconds(), 75);
});

// ── Call sites ──────────────────────────────────────────────────────────────

test("every track() call in the UI uses an allowlisted event name", () => {
  const dir = fileURLToPath(new URL("../components/", import.meta.url));
  for (const file of readdirSync(dir)) {
    const src = readFileSync(dir + file, "utf8");
    for (const [, name] of src.matchAll(/\btrack\(\s*"([^"]+)"/g)) {
      assert.ok(Object.hasOwn(EVENTS, name), `${file}: unknown event "${name}"`);
    }
  }
});
