import TextCleaner from "../components/TextCleaner.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import { getAnalyticsConfig } from "../lib/analytics.js";

const analyticsEnabled = getAnalyticsConfig(process.env) !== null;

export default function Page() {
  return (
    <main className="container">
      <header className="hero">
        <h1>ZeroJunkText</h1>
        <p className="lead">
          Paste text to find hidden Unicode characters, odd whitespace and AI-style formatting artifacts such as zero-width
          spaces, non-breaking spaces, curly quotes, em dashes and stray Markdown. Get back clean plain text with its line
          breaks and indentation intact.
        </p>
        <p className="privacy">
          🔒 Everything runs in your browser. Your text is never uploaded or stored, and reloading the page clears it.
          {analyticsEnabled && " Anonymous visit statistics (no cookies) are collected only if you allow them."}
        </p>
      </header>
      <TextCleaner />
      <SiteFooter analyticsEnabled={analyticsEnabled} />
    </main>
  );
}
