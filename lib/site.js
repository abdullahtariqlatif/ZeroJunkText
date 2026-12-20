// Site-wide details used by the footer and the legal pages. Edit here, not in
// the pages, so every page stays consistent.

export const SITE = {
  name: "ZeroJunkText",
  // Who runs the site (shown as the "operator" in the Privacy Policy and Terms).
  operator: "the maintainer of the ZeroJunkText open-source project (GitHub: abdullahtariqlatif)",
  repoUrl: "https://github.com/abdullahtariqlatif/ZeroJunkText",
  issuesUrl: "https://github.com/abdullahtariqlatif/ZeroJunkText/issues",
  // Optional private contact for privacy requests. Leave empty to show only
  // GitHub issues (which are public).
  contactEmail: "",
  license: "MIT",
  hostingProvider: { name: "Netlify", privacyUrl: "https://www.netlify.com/privacy/" },
  analyticsProvider: { name: "Umami", url: "https://umami.is", privacyUrl: "https://umami.is/privacy" },
  // Update whenever the Privacy Policy or Terms change (YYYY-MM-DD).
  legalUpdated: "2026-12-20",
};

/** "20 December 2026" from an ISO date, independent of the visitor's locale. */
export function formatDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${d} ${months[m - 1]} ${y}`;
}
