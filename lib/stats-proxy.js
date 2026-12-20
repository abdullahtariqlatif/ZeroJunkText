// First-party relay for Umami, run as a Netlify Edge Function
// (netlify/edge-functions/stats.js). It never runs in the browser.
//
// Why: blocklists block umami.is everywhere, so even visitors who click
// "Allow" would not be counted. Serving the script and the endpoint from our
// own domain fixes that. The relay is only used after the visitor's explicit
// consent (the browser code never loads the script without it).
//
// Safety:
//   * Only two fixed upstream URLs (Umami's script and collection endpoint).
//   * Only payloads for OUR website id are forwarded, so it's not an open relay.
//   * Every payload is filtered again with the same allowlist the browser
//     uses, so even a modified client cannot send text through it.
//   * The visitor's IP is passed to Umami (X-Forwarded-For) only so Umami can
//     derive the country, as in Umami's own proxy example. It is not stored here.

import { PROXY_PATHS, UMAMI_DEFAULTS, sanitizeEvent, stripUrl } from "./analytics.js";

export const PROXY_SCRIPT_PATH = PROXY_PATHS.scriptUrl;
export const PROXY_SEND_PATH = `${PROXY_PATHS.hostUrl}/api/send`;
const MAX_BODY = 48_000; // same limit as the Umami tracker

const json = (status, body = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

/** Re-validate a tracker payload. Returns the payload to forward, or null to drop it. */
export function filterPayload(body, websiteId) {
  if (!body || body.type !== "event" || typeof body.payload !== "object" || body.payload === null) return null;
  const p = body.payload;
  if (p.website !== websiteId) return null;
  const out = { ...p, url: stripUrl(p.url), referrer: stripUrl(p.referrer) };
  if (p.name !== undefined) {
    const data = sanitizeEvent(p.name, p.data);
    if (!data) return null;
    out.data = data;
  } else {
    delete out.data; // page views carry no event data
  }
  return { type: "event", payload: out };
}

/**
 * Handle a request to the relay.
 * @param {Request} request
 * @param {{ip?: string, websiteId?: string, fetchImpl?: typeof fetch, upstream?: {scriptUrl: string, hostUrl: string}}} options
 */
export async function handleStatsRequest(request, { ip, websiteId, fetchImpl = fetch, upstream = UMAMI_DEFAULTS } = {}) {
  const { pathname } = new URL(request.url);
  if (!websiteId) return new Response("Not found", { status: 404 });

  if (pathname === PROXY_SCRIPT_PATH) {
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    const res = await fetchImpl(upstream.scriptUrl);
    if (!res.ok) return new Response("Upstream error", { status: 502 });
    return new Response(await res.text(), {
      status: 200,
      headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=3600" },
    });
  }

  if (pathname === PROXY_SEND_PATH) {
    if (request.method !== "POST") return json(405);
    const raw = await request.text();
    if (raw.length > MAX_BODY) return json(413);
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return json(400);
    }
    if (body?.payload?.website !== websiteId) return json(403);
    const filtered = filterPayload(body, websiteId);
    if (!filtered) return json(202); // dropped by the allowlist; nothing sent

    const headers = {
      "content-type": "application/json",
      "user-agent": request.headers.get("user-agent") ?? "",
      "x-umami-website-id": websiteId,
    };
    if (ip) headers["x-forwarded-for"] = ip;
    for (const name of ["x-umami-hostname", "x-umami-cache"]) {
      const value = request.headers.get(name);
      if (value && value.length < 2048) headers[name] = value;
    }
    const res = await fetchImpl(`${upstream.hostUrl.replace(/\/$/, "")}/api/send`, {
      method: "POST",
      headers,
      body: JSON.stringify(filtered),
    });
    return new Response(await res.text(), {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") ?? "application/json", "cache-control": "no-store" },
    });
  }

  return new Response("Not found", { status: 404 });
}
