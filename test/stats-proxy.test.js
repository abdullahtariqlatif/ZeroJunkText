import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PROXY_SCRIPT_PATH, PROXY_SEND_PATH, filterPayload, handleStatsRequest } from "../lib/stats-proxy.js";
import { UMAMI_DEFAULTS } from "../lib/analytics.js";

const ID = "03ebb8ba-be64-4dcb-a012-6d438a97ff02";
const ORIGIN = "https://zerojunktext.netlify.app";

/** Fake fetch that records calls and returns a canned response. */
function fakeFetch(response = { status: 200, body: '{"cache":"abc"}', type: "application/json" }) {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url, init });
    return new Response(response.body, { status: response.status, headers: { "content-type": response.type } });
  };
  fn.calls = calls;
  return fn;
}

const send = (payload, headers = {}) =>
  new Request(ORIGIN + PROXY_SEND_PATH, {
    method: "POST",
    headers: { "content-type": "application/json", "user-agent": "TestAgent/1.0", ...headers },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
  });

const pageview = { type: "event", payload: { website: ID, url: "https://zerojunktext.netlify.app/?q=secret#x", hostname: "zerojunktext.netlify.app" } };

test("serves the tracker script from our domain", async () => {
  const fetchImpl = fakeFetch({ status: 200, body: "/*umami*/", type: "text/javascript" });
  const res = await handleStatsRequest(new Request(ORIGIN + PROXY_SCRIPT_PATH), { websiteId: ID, fetchImpl });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "/*umami*/");
  assert.match(res.headers.get("content-type"), /javascript/);
  assert.equal(fetchImpl.calls[0].url, UMAMI_DEFAULTS.scriptUrl);
});

test("script upstream failure returns 502", async () => {
  const res = await handleStatsRequest(new Request(ORIGIN + PROXY_SCRIPT_PATH), { websiteId: ID, fetchImpl: fakeFetch({ status: 500, body: "", type: "text/plain" }) });
  assert.equal(res.status, 502);
});

test("forwards page views with the visitor IP and user agent, URL stripped", async () => {
  const fetchImpl = fakeFetch();
  const res = await handleStatsRequest(send(pageview, { "x-umami-hostname": "zerojunktext.netlify.app", "x-umami-cache": "tok" }), { websiteId: ID, ip: "203.0.113.7", fetchImpl });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), '{"cache":"abc"}');
  const { url, init } = fetchImpl.calls[0];
  assert.equal(url, "https://gateway.umami.is/api/send");
  assert.equal(init.headers["x-forwarded-for"], "203.0.113.7");
  assert.equal(init.headers["user-agent"], "TestAgent/1.0");
  assert.equal(init.headers["x-umami-website-id"], ID);
  assert.equal(init.headers["x-umami-hostname"], "zerojunktext.netlify.app");
  assert.equal(init.headers["x-umami-cache"], "tok");
  const forwarded = JSON.parse(init.body);
  assert.equal(forwarded.payload.url, "https://zerojunktext.netlify.app/");
});

test("re-applies the event allowlist, so text cannot pass even from a modified client", async () => {
  const fetchImpl = fakeFetch();
  const evil = { type: "event", payload: { website: ID, url: "/", name: "copy", data: { ok: true, text: "my secret document", size: "my secret" } } };
  await handleStatsRequest(send(evil), { websiteId: ID, fetchImpl });
  assert.deepEqual(JSON.parse(fetchImpl.calls[0].init.body).payload.data, { ok: true });
  assert.ok(!fetchImpl.calls[0].init.body.includes("secret"));
});

test("drops unknown events and identify calls without contacting Umami", async () => {
  const fetchImpl = fakeFetch();
  for (const body of [
    { type: "event", payload: { website: ID, url: "/", name: "custom", data: { a: 1 } } },
    { type: "identify", payload: { website: ID, data: { email: "a@b.c" } } },
  ]) {
    const res = await handleStatsRequest(send(body), { websiteId: ID, fetchImpl });
    assert.equal(res.status, 202);
  }
  assert.equal(fetchImpl.calls.length, 0);
});

test("refuses other websites, so it is not an open relay", async () => {
  const fetchImpl = fakeFetch();
  const other = { type: "event", payload: { ...pageview.payload, website: "11111111-2222-3333-4444-555555555555" } };
  const res = await handleStatsRequest(send(other), { websiteId: ID, fetchImpl });
  assert.equal(res.status, 403);
  assert.equal(fetchImpl.calls.length, 0);
});

test("rejects bad requests", async () => {
  const fetchImpl = fakeFetch();
  const opts = { websiteId: ID, fetchImpl };
  assert.equal((await handleStatsRequest(send("{not json"), opts)).status, 400);
  assert.equal((await handleStatsRequest(send("x".repeat(50_000)), opts)).status, 413);
  assert.equal((await handleStatsRequest(new Request(ORIGIN + PROXY_SEND_PATH), opts)).status, 405);
  assert.equal((await handleStatsRequest(new Request(ORIGIN + PROXY_SCRIPT_PATH, { method: "POST", body: "x" }), opts)).status, 405);
  assert.equal((await handleStatsRequest(new Request(ORIGIN + "/zjt/other"), opts)).status, 404);
  assert.equal(fetchImpl.calls.length, 0);
});

test("does nothing when analytics is not configured", async () => {
  const fetchImpl = fakeFetch();
  assert.equal((await handleStatsRequest(send(pageview), { websiteId: undefined, fetchImpl })).status, 404);
  assert.equal((await handleStatsRequest(new Request(ORIGIN + PROXY_SCRIPT_PATH), { websiteId: "", fetchImpl })).status, 404);
  assert.equal(fetchImpl.calls.length, 0);
});

test("filterPayload removes event data from page views", () => {
  const out = filterPayload({ type: "event", payload: { website: ID, url: "/", data: { sneaky: "x" } } }, ID);
  assert.equal(out.payload.data, undefined);
});

test("edge function routes match the relay paths", () => {
  const src = readFileSync(fileURLToPath(new URL("../netlify/edge-functions/stats.js", import.meta.url)), "utf8");
  const paths = JSON.parse(src.match(/path:\s*(\[[^\]]*\])/)[1]);
  assert.deepEqual(paths, [PROXY_SCRIPT_PATH, PROXY_SEND_PATH]);
});
