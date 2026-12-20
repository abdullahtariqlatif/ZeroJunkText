import Link from "next/link";
import { ConsentSettingsButton } from "./ConsentManager.jsx";
import { SITE } from "../lib/site.js";

export default function SiteFooter({ analyticsEnabled }) {
  return (
    <footer className="footer muted small">
      <p>
        Provided as is, without warranty. Always review the cleaned text before using it. {SITE.name} does not detect
        whether text was written by AI.
      </p>
      <nav className="footer-links" aria-label="Legal">
        <Link href="/privacy">Privacy Policy</Link>
        {" · "}
        <Link href="/terms">Terms &amp; Disclaimer</Link>
        {" · "}
        <a href={SITE.repoUrl}>Source code ({SITE.license})</a>
        {analyticsEnabled && (
          <>
            {" · "}
            <ConsentSettingsButton />
          </>
        )}
      </nav>
    </footer>
  );
}
