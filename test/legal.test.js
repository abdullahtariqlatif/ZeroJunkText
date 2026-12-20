// Legal pages: site config is valid, pages are linked, and the policy text
// stays consistent with what the code actually does.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SITE, formatDate } from "../lib/site.js";
import { EVENTS } from "../lib/analytics.js";

const read = (path) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8");
const privacy = read("app/privacy/page.jsx");
const terms = read("app/terms/page.jsx");
const footer = read("components/SiteFooter.jsx");

test("site config has valid links and date", () => {
  for (const url of [SITE.repoUrl, SITE.issuesUrl, SITE.hostingProvider.privacyUrl, SITE.analyticsProvider.privacyUrl]) {
    assert.match(url, /^https:\/\/[^\s]+$/);
  }
  assert.ok(SITE.issuesUrl.startsWith(SITE.repoUrl));
  assert.match(SITE.legalUpdated, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(!Number.isNaN(Date.parse(SITE.legalUpdated)));
  assert.ok(SITE.contactEmail === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(SITE.contactEmail));
});

test("formatDate is locale independent", () => {
  assert.equal(formatDate("2026-12-20"), "20 December 2026");
  assert.equal(formatDate("2027-01-05"), "5 January 2027");
});

test("license in config matches the LICENSE file", () => {
  assert.equal(SITE.license, "MIT");
  assert.match(read("LICENSE"), /^MIT License/);
});

test("every page footer links to the privacy policy, terms and source", () => {
  assert.match(footer, /href="\/privacy"/);
  assert.match(footer, /href="\/terms"/);
  assert.match(footer, /SITE\.repoUrl/);
  for (const page of ["app/page.jsx", "components/LegalPage.jsx"]) assert.match(read(page), /<SiteFooter/);
});

test("privacy policy covers the essentials", () => {
  for (const phrase of [
    "never uploaded",
    "no cookies",
    "Global Privacy Control",
    "Do Not Track",
    "withdraw",
    "Your rights",
    "data protection authority",
    "Children",
    "do not sell",
    "/terms",
  ]) {
    assert.ok(privacy.includes(phrase), `missing: ${phrase}`);
  }
});

test("privacy policy describes every feature event the code can send", () => {
  // Each allowlisted event must be covered by the "Which features you use" list.
  const described = { paste: "paste", copy: "copy", clear: "clear", "quick-toggle": "quick options", "rule-change": "rule settings", engaged: "how long the page was open", example: "Which features you use", "output-view": "Which features you use" };
  for (const name of Object.keys(EVENTS)) {
    assert.ok(described[name], `privacy policy mapping missing for event "${name}"`);
    assert.ok(privacy.includes(described[name]), `privacy policy doesn't mention "${described[name]}" (event ${name})`);
  }
});

test("terms include the protective clauses", () => {
  for (const phrase of [
    "as is",
    "without warranties",
    "Not an AI detector",
    "Always review the cleaned text",
    "Limitation of liability",
    "consumer protection",
    "Acceptable use",
    "SITE.license",
    "/privacy",
  ]) {
    assert.ok(terms.includes(phrase), `missing: ${phrase}`);
  }
});
