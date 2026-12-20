import Link from "next/link";
import { ConsentSettingsButton } from "./ConsentManager.jsx";

export default function SiteFooter({ analyticsEnabled }) {
  return (
    <footer className="footer muted small">
      <p>Detection is based on character properties and configurable rules, not on guessing who wrote the text.</p>
      <p className="footer-links">
        <Link href="/privacy">Privacy</Link>
        {analyticsEnabled && (
          <>
            {" · "}
            <ConsentSettingsButton />
          </>
        )}
      </p>
    </footer>
  );
}
