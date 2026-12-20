import Link from "next/link";
import SiteFooter from "./SiteFooter.jsx";
import { SITE, formatDate } from "../lib/site.js";

/** Shared layout for the Privacy Policy and Terms pages. */
export default function LegalPage({ title, analyticsEnabled, children }) {
  return (
    <main className="container prose">
      <p>
        <Link href="/">← Back to {SITE.name}</Link>
      </p>
      <h1>{title}</h1>
      <p className="muted small">Last updated: {formatDate(SITE.legalUpdated)}</p>
      {children}
      <SiteFooter analyticsEnabled={analyticsEnabled} />
    </main>
  );
}

/** How to reach the operator: email if configured, plus GitHub issues. */
export function ContactLine() {
  return (
    <>
      {SITE.contactEmail && (
        <>
          by email at <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>, or{" "}
        </>
      )}
      by opening an issue on <a href={SITE.issuesUrl}>GitHub</a>
      {!SITE.contactEmail && " (issues are public, so please don't include personal details there)"}
    </>
  );
}
