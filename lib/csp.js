// Content-Security-Policy for production builds. By default the page may only
// load from and talk to its own origin. When analytics is configured, exactly
// the analytics script origin and the analytics endpoint origin are added.

export function buildCsp(analytics = null) {
  const scriptSrc = ["'self'", "'unsafe-inline'"];
  const connectSrc = ["'self'"];
  // Same-origin (relayed) analytics is already covered by 'self'.
  const origin = (url) => (url.startsWith("/") ? "'self'" : new URL(url).origin);
  if (analytics) {
    scriptSrc.push(origin(analytics.scriptUrl));
    connectSrc.push(origin(analytics.hostUrl));
  }
  return [
    "default-src 'self'",
    `script-src ${[...new Set(scriptSrc)].join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${[...new Set(connectSrc)].join(" ")}`,
    "form-action 'none'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join("; ");
}
