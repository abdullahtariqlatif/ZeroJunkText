// Optional, consent-based, anonymous usage statistics via Umami
// (https://umami.is): open source and cookieless, no npm package needed.
//
// Guarantees, enforced here and covered by tests:
//   * Nothing loads or is sent unless analytics is configured at build time
//     AND the visitor clicked "Allow".
//   * Every outgoing payload passes through `beforeSend`, which drops it if
//     consent was withdrawn, strips URL query strings / hashes, and only lets
//     through allowlisted events whose fields are numbers, booleans or values
//     from fixed lists. Pasted text cannot be sent, even by mistake.

import { QUICK_TOGGLES } from "./quick-toggles.js";
import { RULES, MODES } from "./rules.js";

export const UMAMI_DEFAULTS = {
  scriptUrl: "https://cloud.umami.is/script.js",
  hostUrl: "https://gateway.umami.is",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Same-origin relay paths served by netlify/edge-functions/stats.js (see
// lib/stats-proxy.js). Kept here so browser code doesn't import server code.
export const PROXY_PATHS = { scriptUrl: "/zjt/s.js", hostUrl: "/zjt" };

/**
 * Read build-time configuration. Returns null (analytics fully disabled, no
 * banner) unless NEXT_PUBLIC_UMAMI_WEBSITE_ID is a valid id.
 * With NEXT_PUBLIC_UMAMI_PROXY=true the tracker and its endpoint are served
 * from our own domain (needs the Netlify edge function), so ad blockers that
 * block umami.is don't silently override a visitor's "Allow".
 */
export function getAnalyticsConfig(env) {
  const websiteId = env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim();
  if (!websiteId || !UUID.test(websiteId)) return null;
  const domains = env.NEXT_PUBLIC_UMAMI_DOMAINS?.trim() || "";
  if (env.NEXT_PUBLIC_UMAMI_PROXY?.trim() === "true") {
    return { websiteId, ...PROXY_PATHS, domains, proxy: true };
  }
  const scriptUrl = env.NEXT_PUBLIC_UMAMI_SCRIPT_URL?.trim() || UMAMI_DEFAULTS.scriptUrl;
  const hostUrl = env.NEXT_PUBLIC_UMAMI_HOST_URL?.trim() || UMAMI_DEFAULTS.hostUrl;
  for (const url of [scriptUrl, hostUrl]) {
    if (!/^https:\/\//.test(url)) throw new Error(`Analytics URLs must use https: ${url}`);
  }
  return { websiteId, scriptUrl, hostUrl, domains, proxy: false };
}

// ── Event allowlist ─────────────────────────────────────────────────────────

export const SIZE_BUCKETS = ["0", "1-100", "101-1k", "1k-10k", "10k-100k", "100k+"];

/** Coarse size bucket, so even text length is never reported exactly. */
export function sizeBucket(n) {
  if (!n) return "0";
  if (n <= 100) return "1-100";
  if (n <= 1000) return "101-1k";
  if (n <= 10000) return "1k-10k";
  if (n <= 100000) return "10k-100k";
  return "100k+";
}

const ENUMS = {
  size: SIZE_BUCKETS,
  toggle: QUICK_TOGGLES.map((t) => t.id),
  rule: RULES.map((r) => r.id),
  mode: MODES,
  view: ["clean", "changes"],
  choice: ["granted", "denied"],
};

// event name → allowed fields and their type ("bool", "seconds" or an ENUMS key)
export const EVENTS = {
  paste: { size: "size" },
  example: {},
  clear: {},
  copy: { size: "size", ok: "bool" },
  "quick-toggle": { toggle: "toggle", on: "bool" },
  "rule-change": { rule: "rule", mode: "mode" },
  "output-view": { view: "view" },
  engaged: { seconds: "seconds" },
};

const MAX_SECONDS = 6 * 60 * 60;

/** Validate event data against the allowlist. Returns null to drop the event. */
export function sanitizeEvent(name, data = {}) {
  const schema = Object.hasOwn(EVENTS, name) ? EVENTS[name] : null;
  if (!schema) return null;
  const out = {};
  for (const [key, type] of Object.entries(schema)) {
    if (!Object.hasOwn(data ?? {}, key)) continue;
    const value = data[key];
    if (type === "bool") {
      if (typeof value === "boolean") out[key] = value;
    } else if (type === "seconds") {
      if (Number.isFinite(value) && value >= 0) out[key] = Math.min(Math.round(value), MAX_SECONDS);
    } else if (ENUMS[type].includes(value)) {
      out[key] = value;
    }
  }
  return out;
}

/** Remove query strings and hashes from URLs. */
export function stripUrl(url) {
  if (typeof url !== "string") return url;
  return url.split(/[?#]/)[0];
}

// ── Runtime state ───────────────────────────────────────────────────────────

let enabled = false;

export function setAnalyticsEnabled(value) {
  enabled = value === true;
}

export function isAnalyticsEnabled() {
  return enabled;
}

/**
 * Umami calls this for every payload (via data-before-send). Returning a
 * falsy value cancels the request.
 */
export function beforeSend(type, payload) {
  if (!enabled || !payload || typeof payload !== "object") return null;
  const out = { ...payload, url: stripUrl(payload.url), referrer: stripUrl(payload.referrer) };
  if (type === "event") {
    if (payload.name === undefined) return out; // page view
    const data = sanitizeEvent(payload.name, payload.data);
    if (!data) return null;
    out.data = data;
    return out;
  }
  return null; // identify and anything else
}

/** Record an allowlisted event. No-op unless consent was granted. */
export function track(name, data, win = globalThis) {
  if (!enabled) return false;
  const clean = sanitizeEvent(name, data);
  if (!clean || typeof win.umami?.track !== "function") return false;
  try {
    win.umami.track(name, clean);
    return true;
  } catch {
    return false;
  }
}

const SCRIPT_ID = "zjt-umami";
const HOOK_NAME = "__zjtBeforeSend";

/** Insert the Umami script once. Only called after consent is granted. */
export function loadAnalytics(config, doc = globalThis.document, win = globalThis) {
  if (!config || !doc || doc.getElementById(SCRIPT_ID)) return false;
  win[HOOK_NAME] = beforeSend;
  const script = doc.createElement("script");
  script.id = SCRIPT_ID;
  script.src = config.scriptUrl;
  script.defer = true;
  script.setAttribute("data-website-id", config.websiteId);
  script.setAttribute("data-host-url", config.hostUrl);
  script.setAttribute("data-before-send", HOOK_NAME);
  script.setAttribute("data-exclude-search", "true");
  script.setAttribute("data-exclude-hash", "true");
  if (config.domains) script.setAttribute("data-domains", config.domains);
  doc.head.appendChild(script);
  return true;
}

// ── Session time ────────────────────────────────────────────────────────────

/** Counts time while the page is visible (time in background tabs is excluded). */
export function createEngagementTimer(now = () => Date.now()) {
  let total = 0;
  let since = null;
  return {
    start() {
      if (since === null) since = now();
    },
    pause() {
      if (since !== null) {
        total += now() - since;
        since = null;
      }
    },
    seconds() {
      return Math.round((total + (since !== null ? now() - since : 0)) / 1000);
    },
  };
}
