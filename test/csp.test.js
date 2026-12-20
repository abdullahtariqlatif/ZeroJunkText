import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCsp } from "../lib/csp.js";
import { getAnalyticsConfig } from "../lib/analytics.js";

const directive = (csp, name) => csp.split("; ").find((d) => d.startsWith(name + " "));

test("without analytics the page can only connect to itself", () => {
  const csp = buildCsp(null);
  assert.equal(directive(csp, "connect-src"), "connect-src 'self'");
  assert.equal(directive(csp, "script-src"), "script-src 'self' 'unsafe-inline'");
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /form-action 'none'/);
});

test("with analytics, exactly the script and endpoint origins are added", () => {
  const cfg = getAnalyticsConfig({ NEXT_PUBLIC_UMAMI_WEBSITE_ID: "2b5f3c1e-8a4d-4f6b-9c2e-1d3f5a7b9c0d" });
  const csp = buildCsp(cfg);
  assert.equal(directive(csp, "script-src"), "script-src 'self' 'unsafe-inline' https://cloud.umami.is");
  assert.equal(directive(csp, "connect-src"), "connect-src 'self' https://gateway.umami.is");
});

test("proxied analytics needs no external origins at all", () => {
  const cfg = getAnalyticsConfig({ NEXT_PUBLIC_UMAMI_WEBSITE_ID: "2b5f3c1e-8a4d-4f6b-9c2e-1d3f5a7b9c0d", NEXT_PUBLIC_UMAMI_PROXY: "true" });
  const csp = buildCsp(cfg);
  assert.equal(directive(csp, "script-src"), "script-src 'self' 'unsafe-inline'");
  assert.equal(directive(csp, "connect-src"), "connect-src 'self'");
});

test("self-hosted analytics on one origin is not duplicated", () => {
  const csp = buildCsp({ scriptUrl: "https://s.example.org/script.js", hostUrl: "https://s.example.org" });
  assert.equal(directive(csp, "connect-src"), "connect-src 'self' https://s.example.org");
});
