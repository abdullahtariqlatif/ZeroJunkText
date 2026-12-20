import "./globals.css";
import { getAnalyticsConfig } from "../lib/analytics.js";
import { buildCsp } from "../lib/csp.js";
import ConsentManager from "../components/ConsentManager.jsx";

export const metadata = {
  title: "ZeroJunkText: clean hidden characters & AI text artifacts",
  description:
    "Find and remove zero-width spaces, non-breaking spaces, invisible Unicode and AI formatting artifacts. Runs entirely in your browser.",
  referrer: "no-referrer",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
};

// Read at build time (static export). Null unless NEXT_PUBLIC_UMAMI_WEBSITE_ID is set.
const analytics = getAnalyticsConfig(process.env);

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {/* In production the page may only talk to its own origin (plus the
            analytics endpoint, if configured). Dev mode needs eval + websockets. */}
        {process.env.NODE_ENV === "production" && <meta httpEquiv="Content-Security-Policy" content={buildCsp(analytics)} />}
      </head>
      <body>
        {children}
        <ConsentManager config={analytics} />
      </body>
    </html>
  );
}
