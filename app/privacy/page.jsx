import Link from "next/link";
import LegalPage, { ContactLine } from "../../components/LegalPage.jsx";
import { getAnalyticsConfig } from "../../lib/analytics.js";
import { SITE } from "../../lib/site.js";

export const metadata = {
  title: `Privacy Policy · ${SITE.name}`,
  description: `What ${SITE.name} does and doesn't collect.`,
};

const analytics = getAnalyticsConfig(process.env);
const analyticsEnabled = analytics !== null;
const { hostingProvider: host, analyticsProvider: stats } = SITE;

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" analyticsEnabled={analyticsEnabled}>
      <div className="callout">
        <strong>In short:</strong> the text you paste never leaves your browser. We set no cookies, show no ads and
        don&rsquo;t sell data.
        {analyticsEnabled
          ? " Anonymous visit statistics are collected only if you click “Allow”."
          : " We don’t collect usage statistics."}
      </div>

      <h2>1. Who we are</h2>
      <p>
        {SITE.name} is a free, open-source tool run by {SITE.operator} (&ldquo;we&rdquo;, &ldquo;us&rdquo;). You can
        contact us <ContactLine />.
      </p>

      <h2>2. The text you paste</h2>
      <p>
        All analysis and cleaning happens locally in your browser. Your text and the cleaned result are{" "}
        <strong>never uploaded, stored, logged or shared</strong> with us or anyone else, including our hosting and
        analytics providers. They exist only in your browser tab&rsquo;s memory and are gone when you reload or close
        the page. The page&rsquo;s security policy blocks it from sending data to any server other than those listed
        below.
      </p>

      <h2>3. Hosting</h2>
      <p>
        The site is hosted by {host.name}. Like any web host, {host.name} receives standard technical information when
        your browser requests the site&rsquo;s files: your IP address, browser type, the page requested and the time.
        This is needed to deliver the site and keep it secure (our legitimate interest). It never includes the text you
        paste. See <a href={host.privacyUrl}>{host.name}&rsquo;s privacy policy</a>.
      </p>

      <h2>4. Anonymous statistics</h2>
      {analyticsEnabled ? (
        <>
          <p>
            Only if you click <strong>Allow</strong> in the banner, we use <a href={stats.url}>{stats.name}</a>, a
            privacy-focused, open-source analytics service, to understand how the site is used. Our legal basis is your
            consent, which you can withdraw at any time with <em>Analytics settings</em> at the bottom of every page.
            Withdrawing stops collection immediately.
          </p>
          {analytics.proxy && (
            <p>
              So that ad blockers don&rsquo;t override the choice you make here, the statistics script and data are
              served through a small relay on this website (run by {host.name}). The relay checks the data again
              against the list below, passes your IP address to {stats.name} only so it can work out your country, and
              stores nothing itself.
            </p>
          )}
          <p>What is recorded:</p>
          <ul>
            <li>Pages viewed, the website that referred you, and how long the page was open and visible</li>
            <li>
              Approximate country (derived from your IP address), browser, operating system, device type, screen size
              and language
            </li>
            <li>
              Which features you use (paste, copy, clear, quick options and rule settings), with text sizes only as
              rough ranges such as &ldquo;1k&ndash;10k characters&rdquo;
            </li>
          </ul>
          <p>
            Never recorded: the text you paste or the cleaned result, URL query strings, or your name, email or other
            identifying details. {stats.name} uses no cookies and, according to its documentation, does not store IP
            addresses or build profiles of individual visitors. Statistics are kept for as long as our {stats.name}{" "}
            plan retains them. See <a href={stats.privacyUrl}>{stats.name}&rsquo;s privacy policy</a>.
          </p>
          <p>
            If your browser sends a <strong>Global Privacy Control</strong> or <strong>Do Not Track</strong> signal,
            nothing is collected unless you explicitly opt in.
          </p>
        </>
      ) : (
        <p>We don&rsquo;t collect usage statistics.</p>
      )}

      <h2>5. Cookies and storage on your device</h2>
      <p>
        We set <strong>no cookies</strong>.
        {analyticsEnabled
          ? " The only thing stored on your device is your analytics choice (the word “granted” or “denied” in your browser’s local storage), so we don’t ask you on every visit. You can delete it at any time by clearing your browser’s site data."
          : " Nothing is stored on your device."}
      </p>

      <h2>6. Selling, sharing and advertising</h2>
      <p>
        We do not sell or &ldquo;share&rdquo; personal information (as those terms are used in California law), and
        the site shows no ads. If that ever changes, we will update this policy first and ask for your consent where
        the law requires it.
      </p>

      <h2>7. Your rights</h2>
      <p>
        Depending on where you live (for example under the EU or UK GDPR, or California law), you may have the right
        to access, correct or delete personal data about you, to object to or restrict its use, to withdraw consent,
        and to complain to your local data protection authority. Because we don&rsquo;t keep identifiers, we usually
        cannot link statistics to a particular person, but we will help where we can. Contact us <ContactLine />.
      </p>

      <h2>8. International processing</h2>
      <p>
        Our hosting and analytics providers may process the limited data described above in countries other than
        yours, under their own safeguards.
      </p>

      <h2>9. Children</h2>
      <p>
        The site is not directed at children under 13 (or under 16 in the EU/UK), and we do not knowingly collect their
        personal data.
      </p>

      <h2>10. Changes</h2>
      <p>
        We may update this policy. The date at the top shows the latest version. Significant changes, such as adding
        advertising, will be clearly announced on the site.
      </p>

      <p>
        See also our <Link href="/terms">Terms of Use</Link>.
      </p>
    </LegalPage>
  );
}
