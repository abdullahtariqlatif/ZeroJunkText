import Link from "next/link";
import SiteFooter from "../../components/SiteFooter.jsx";
import { getAnalyticsConfig } from "../../lib/analytics.js";

export const metadata = {
  title: "Privacy · ZeroJunkText",
  description: "What ZeroJunkText does and doesn't collect.",
};

const analyticsEnabled = getAnalyticsConfig(process.env) !== null;

export default function PrivacyPage() {
  return (
    <main className="container prose">
      <p>
        <Link href="/">← Back to ZeroJunkText</Link>
      </p>
      <h1>Privacy</h1>

      <h2>Your text</h2>
      <p>
        Text you paste is analyzed and cleaned entirely inside your browser. It is never uploaded, never stored (not in
        cookies, local storage or anywhere else) and never shared with anyone, including analytics. Reloading the page
        clears it.
      </p>

      <h2>Anonymous statistics</h2>
      {analyticsEnabled ? (
        <>
          <p>
            Only if you click <strong>Allow</strong>, we count visits using{" "}
            <a href="https://umami.is" rel="noreferrer">
              Umami
            </a>
            , a privacy-focused, open-source analytics tool that <strong>does not use cookies</strong> and does not
            build profiles of you. What is recorded:
          </p>
          <ul>
            <li>Page views, the referring website, and time spent on the page while it is visible</li>
            <li>Country (derived from your IP address, which is not stored), browser, operating system, device type, screen size and language</li>
            <li>
              Which features are used: paste, copy, clear, quick options and rule settings, with text sizes only as coarse
              ranges (e.g. &ldquo;1k–10k characters&rdquo;)
            </li>
          </ul>
          <p>
            Never recorded: the text you paste or the cleaned result, URL query strings, or anything that identifies you
            personally. If your browser sends a Global Privacy Control or Do Not Track signal, nothing is collected
            unless you explicitly opt in.
          </p>
          <p>
            Your choice is remembered in your browser&rsquo;s local storage (only the word &ldquo;granted&rdquo; or
            &ldquo;denied&rdquo;) so we don&rsquo;t ask on every visit. You can change it at any time with{" "}
            <em>Analytics settings</em> at the bottom of the page.
          </p>
        </>
      ) : (
        <p>This site does not collect any statistics.</p>
      )}

      <h2>Cookies</h2>
      <p>This site sets no cookies.</p>
      <SiteFooter analyticsEnabled={analyticsEnabled} />
    </main>
  );
}
