// Netlify Edge Function: serves the Umami tracker and relays its events from
// our own domain. All logic (and its tests) lives in lib/stats-proxy.js.
// Netlify deploys this automatically from netlify/edge-functions/; no
// dashboard setting is needed.

import { handleStatsRequest } from "../../lib/stats-proxy.js";

export default (request, context) =>
  handleStatsRequest(request, {
    ip: context.ip,
    // `Netlify` is a global provided by the edge runtime.
    websiteId: Netlify.env.get("NEXT_PUBLIC_UMAMI_WEBSITE_ID"),
  });

// Must be literal values: Netlify reads this without running the code.
// Keep in sync with PROXY_SCRIPT_PATH / PROXY_SEND_PATH (a test checks this).
export const config = { path: ["/zjt/s.js", "/zjt/api/send"] };
