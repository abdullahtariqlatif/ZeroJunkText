# ZeroJunkText

A small web tool that finds and removes hidden Unicode characters, unusual whitespace and AI/LLM formatting
artifacts from text, while keeping its structure (line breaks, indentation, paragraph spacing) intact.

- **Paste** text and see every detection highlighted by category (hover for the character name, code point and
  what will happen to it).
- **Quick options:** one click to straighten curly quotes, replace em/en dashes with `-`, or remove emoji.
- **Choose** per rule whether it is *cleaned*, only *highlighted*, or *off*.
- **Review** the cleaned text or a "Show changes" diff, then **copy** it as plain text.

## Privacy

Everything runs in the browser. There is no backend, database or cookies, and the text is never stored or sent
anywhere. Reloading the page clears it. Production builds include a Content-Security-Policy that only lets the page
talk to its own origin (plus the analytics endpoint, if you enable it), and the input has spellcheck disabled so the
browser doesn't send it to a cloud spellchecker.

### Optional anonymous analytics

Analytics is **off unless you configure it**. When `NEXT_PUBLIC_UMAMI_WEBSITE_ID` is set at build time:

- Visitors see a small banner. Nothing loads and nothing is sent until they click **Allow**. Their choice is
  remembered (only the word `granted`/`denied` in localStorage), and they can change it via *Analytics settings*
  in the footer. Browsers sending Global Privacy Control or Do Not Track count as "denied" unless the visitor opts in.
- [Umami](https://umami.is) is cookieless. You get page views, visitors, visit duration, referrers, countries,
  devices, browsers, plus these custom events: `paste`, `copy`, `clear`, `example`, `quick-toggle`, `rule-change`,
  `output-view`, and `engaged` (seconds the tab was visible, sent when the visitor leaves).
- Every payload passes through an allowlist (`lib/analytics.js`, `beforeSend`). Only known events with numbers,
  booleans or fixed values get through, text sizes are coarse ranges, and URL queries/hashes are stripped. The pasted
  text cannot be sent. The CSP allows exactly the Umami script and endpoint origins.
- **Ad blockers don't decide for the visitor.** Only real clicks count, so extensions that auto-click "reject" are
  ignored and the visitor still gets the choice. On Netlify the tracker and its endpoint are served from the site's
  own domain (`/zjt/*`) by a small Edge Function ([`netlify/edge-functions/stats.js`](netlify/edge-functions/stats.js),
  logic in [`lib/stats-proxy.js`](lib/stats-proxy.js)). Blocklists that block `umami.is` would otherwise silently
  override an "Allow". The relay only accepts this site's website ID, re-applies the event allowlist, and passes the
  visitor IP to Umami for country lookup only. It is enabled by `NEXT_PUBLIC_UMAMI_PROXY = "true"` in `netlify.toml`.
- `/privacy` describes what's collected.

Setup: create a free [Umami Cloud](https://cloud.umami.is) account (or self-host), add a website, and set the
variables from [`.env.example`](.env.example) in your host's environment settings (Vercel → Settings → Environment
Variables; Netlify → Site configuration → Environment variables), then redeploy.

### Legal pages

`/privacy` (Privacy Policy) and `/terms` (Terms of Use & Disclaimer) are linked from every page's footer, along
with a short "provided as is / not an AI detector" notice. Site details used by these pages (operator, contact,
providers, "last updated" date) live in [`lib/site.js`](lib/site.js). Set `contactEmail` there if you want a private
contact address, and bump `legalUpdated` whenever the policies change. These pages are a good-faith starting point,
not legal advice.

## What gets detected

| Category | Examples | Default |
| --- | --- | --- |
| Invisible & unusual | zero-width space, BOM, stray ZWJ/ZWNJ, NBSP and other unusual spaces, line/paragraph separators, control chars, soft hyphens, bidi overrides, hidden tag characters (with the hidden text decoded), stray variation selectors, fillers | cleaned |
| Invisible & unusual | direction marks (LRM/RLM), ideographic space, replacement char `�` | highlighted only |
| AI / formatting | trailing whitespace, `---`/`═══` separator lines, `#` heading markers, `**bold**` markers, `•` bullets → `- `, em/en dashes, curly quotes, `…`, 𝐟𝐚𝐧𝐜𝐲 math letters | cleaned |
| AI / formatting | arrows, multiple spaces between words | highlighted only |
| AI / formatting | extra blank lines, emoji (flags, skin tones, ZWJ sequences, keycaps) | off |

Detection uses character properties and explicit rules, so it does not guess who wrote the text. Legitimate uses are
left alone: emoji ZWJ sequences, flag emoji, joiners in Persian/Indic scripts, and variation selectors after emoji or
CJK ideographs. All rules live in [`lib/rules.js`](lib/rules.js) as plain objects.

## Project layout

Next.js App Router conventions, with a Rails-like split of logic, views and tests:

```
app/            Next.js routes: layout, home page, /privacy, /terms, global CSS, icon
components/     React UI (TextCleaner: the tool; ConsentManager: analytics banner)
lib/            Pure, framework-free logic
  rules.js        detection rules (the "config")
  quick-toggles.js  one-click groups of rules (quotes, dashes, emoji)
  analytics.js    consent-gated Umami loader, event allowlist, session timer
  consent.js      remembers the visitor's analytics choice
  csp.js          Content-Security-Policy builder
  stats-proxy.js  first-party Umami relay (runs as a Netlify Edge Function, never in the browser)
  site.js         site name, operator, contact and links for the legal pages
  analyzer.js     analyze → spans, clean, segments, summarize
  unicode.js      character names, badge labels, helpers
  clipboard.js    plain-text copy with fallback
test/           node:test suites for everything in lib/ plus privacy guard rails
netlify/        edge-functions/stats.js: thin wrapper around lib/stats-proxy.js
bin/serve.js    zero-dependency static server to preview the build
```

## Development

Requires Node.js 20.9+. The only dependencies are `next`, `react` and `react-dom`, and tests use Node's built-in
runner.

```bash
npm install          # or: npm install --ignore-scripts
npm run dev          # http://localhost:3000
npm test             # run the test suite
npm run build        # static export to ./out
npm start            # preview ./out at http://localhost:3000
```

## Deploying (free)

The build is a fully static site in `out/`.

- **Vercel:** import the repo. Next.js is detected automatically, no settings needed.
- **Netlify:** import the repo. `netlify.toml` already sets `npm run build` and the `out` publish directory.
- **Cloudflare Pages / GitHub Pages / any static host:** run `npm run build` and upload `out/`.
