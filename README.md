# SiteLens — AI Website Intelligence & Deep Audit Platform

> Enter one homepage URL → SiteLens intelligently crawls the whole site and returns a complete,
> agency-grade audit: SEO, performance, accessibility, security, technologies, Shopify analysis,
> tracking, schema, links, images and metadata — plus AI recommendations, a client proposal and
> an agency pitch. Inspired by Semrush, Ahrefs, BuiltWith, Screaming Frog and GTmetrix, and
> optimised for agencies, Shopify developers, SEO teams and B2B lead-generation.

---

## Table of contents

1. [Highlights](#highlights)
2. [Screenshots / pages](#screenshots--pages)
3. [Quick start](#quick-start)
4. [Optional: GPT recommendations](#optional-gpt-recommendations)
5. [How it works](#how-it-works)
6. [Dashboard sections](#dashboard-sections-20)
7. [Technology detection](#technology-detection)
8. [Exports](#exports)
9. [Project structure](#project-structure)
10. [API reference](#api-reference)
11. [Configuration](#configuration)
12. [Hosting & deployment](#hosting--deployment)
13. [Scaling to production](#scaling-to-production)
14. [Tech stack](#tech-stack)
15. [Roadmap / not-yet-live](#roadmap--what-is-wired-but-not-yet-live)
16. [Troubleshooting](#troubleshooting)
17. [FAQ](#faq)

---

## Highlights

- **Smart crawler** — queue-based recursive internal-link crawling with sitemap detection,
  robots.txt parsing, crawl-depth control, duplicate avoidance, redirect-chain tracking and
  **priority crawling** for products, collections, blogs, contact, cart and about pages.
- **11 analyzers** — SEO, performance, accessibility, security, technologies, Shopify, schema,
  metadata, links, images and contacts, producing severity-ranked issues and per-page scores.
- **Enterprise dashboard** — 20 sections, collapsible sidebar, dark/light mode, real-time crawl
  progress, searchable/sortable tables, expandable site-tree explorer, interactive charts and
  click-through page detail drawers.
- **AI layer** — works offline with a built-in heuristic engine (zero API cost) or GPT when a key
  is set. Generates an executive summary, prioritised recommendations, CRO ideas, growth
  opportunities, a client proposal and an agency pitch.
- **Exports** — 13-sheet hyperlinked Excel workbook, CSV (pages/issues), full JSON, shareable link.
- **No database required to start** — the crawler, API and dashboard run in a single Next.js app
  and reports persist to disk as JSON. Production storage/queue are swap-in seams.

---

## Screenshots / pages

| Route | What it is |
| --- | --- |
| `/` | Landing page — URL input, crawl options, recent crawls |
| `/features` | Every feature and all 20 dashboard sections explained |
| `/how-to-use` | Step-by-step guide + local run + hosting instructions |
| `/faq` | Frequently asked questions |
| `/dashboard/<id>` | The full audit dashboard for a crawl |

---

## Quick start

Requirements: **Node.js 18.18+** (developed on Node 24) and npm.

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev

# 3. Open the app
#    http://localhost:3000
```

Type a URL on the home page (e.g. `example.com`), optionally adjust the page limit and depth, and
click **Analyze**. You'll watch the live crawl and land in the dashboard when it finishes.

> Keep the terminal running while you use the app. Reports are saved to `.data/reports/*.json`, so
> they persist across restarts and appear under "Recent crawls" on the home page.

Production build:

```bash
npm run build
npm run start      # serves on http://localhost:3000 (honours $PORT)
```

---

## Optional: GPT recommendations

SiteLens ships with a **heuristic AI engine** that writes all AI content with **zero API cost**, so
the product is fully functional offline. To use OpenAI GPT instead:

```bash
cp .env.example .env
```

```ini
# .env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini   # optional, this is the default
```

Restart the server. If the key is missing or the API call fails, SiteLens automatically falls back
to the heuristic engine — it never blocks a report.

---

## How it works

```
URL ─▶ Discover ──▶ Crawl (priority queue) ──▶ Analyze ──▶ AI ──▶ Persist ──▶ Dashboard
        robots.txt     concurrency-limited        11           heuristic    JSON on disk
        sitemap.xml    depth + dedupe             analyzers     or GPT
```

1. **Discover** — fetch and parse `robots.txt` (disallow rules + sitemap hints) and locate
   `sitemap.xml` / `sitemap_index.xml`, seeding important URLs.
2. **Crawl** — a priority queue crawls internal links first by importance (home → product →
   collection → contact → about → blog …), honouring depth and page limits, skipping binary assets
   and duplicates, and tracking redirect chains.
3. **Analyze** — each page runs through the analyzers; the site is aggregated (duplicate titles,
   orphan pages, broken-link validation, stats and scores).
4. **AI** — recommendations, proposal and pitch are generated (heuristic or GPT).
5. **Persist** — the structured report is written to `.data/reports/<id>.json`.
6. **Dashboard** — the UI polls progress in real time, then renders the full report.

---

## Dashboard sections (20)

Overview · Full Site Crawl · Technologies · SEO Audit · Performance · Accessibility · Security ·
Shopify Analysis · Scripts & Assets · Images & Media · Internal Links · Broken Links ·
Redirect Chains · Blog Analysis · Metadata Explorer · Schema Markup · Tracking Pixels ·
Contact & Social · AI Recommendations · Export Center.

Each table is searchable, sortable and paginated; page rows open a detail drawer with scores,
metadata, links, images, technologies and per-page issues; the site-tree explorer is expandable.

---

## Technology detection

A BuiltWith-style signature engine (80+ rules) matches against markup, script sources, HTTP
headers, meta tags and cookies, each with a confidence score. Detected categories include:

- **Platforms / CMS** — Shopify, WordPress, WooCommerce, Wix, Squarespace, Webflow, BigCommerce,
  Magento, Ghost, Drupal, HubSpot CMS
- **JS frameworks / libraries** — React, Next.js, Vue, Nuxt, Angular, Svelte, jQuery, Alpine, GSAP
- **Analytics & tracking** — GA4, GTM, Meta Pixel, TikTok, Pinterest, Snap, Hotjar, Clarity,
  Segment, Mixpanel, Plausible, Klaviyo
- **CDN / hosting / servers** — Cloudflare, Fastly, CloudFront, Vercel, Netlify, Nginx, Apache
- **Payments** — Stripe, PayPal, Shop Pay, Klarna, Afterpay
- **CRM / support / reviews / subscriptions** — HubSpot, Intercom, Drift, Zendesk, Gorgias,
  Mailchimp, Yotpo, Judge.me, Loox, Trustpilot, Recharge, Bold, Seal
- **Fonts** — Google Fonts, Font Awesome, Adobe Fonts

---

## Exports

| Format | Contents |
| --- | --- |
| **Excel (.xlsx)** | 13 hyperlinked sheets: Overview, All Pages, SEO Issues, Technologies, Images, Scripts, Security, Performance, Blog Pages, Broken Links, Recommendations, Shopify Insights, Contacts & Socials |
| **CSV** | All pages (`?sheet=pages`) or all issues (`?sheet=issues`) |
| **JSON** | Complete structured report |
| **Shareable link** | `/dashboard/<id>` |

All available from the dashboard **Export Center**.

---

## Project structure

The crawler engine is fully decoupled from the UI — nothing in `lib/` imports React.

```
lib/
  types.ts                 Shared domain model
  crawler/
    fetcher.ts             Resilient fetch + redirect-chain tracking + timeouts
    robots.ts              robots.txt + sitemap discovery/parsing
    engine.ts              Queue-based, priority, depth-controlled recursive crawler
  analyzers/
    tech.ts                Technology + tracking-pixel fingerprinting
    metadata.ts            Title/desc/canonical/OG/Twitter/headings/word count
    links.ts               Link/image/script extraction, URL categorisation, crawl priority
    schema.ts              JSON-LD / microdata / RDFa structured data
    security.ts            SSL, HSTS, CSP, headers, cookies, mixed content + grade
    shopify.ts             Theme/app detection + CRO observations
    contacts.ts            Emails, phones, socials, addresses
    audit.ts               Per-page SEO/perf/a11y/security scoring + issues
  ai.ts                    OpenAI (optional) + heuristic recommendation generator
  store.ts                 In-memory + JSON-on-disk store (swap-in seam for DB)
  runner.ts                Background crawl job orchestration (swap-in seam for a queue worker)
  export/
    excel.ts               13-sheet hyperlinked ExcelJS workbook
    csv.ts                 CSV exporters

app/
  page.tsx                 Landing + URL input + recent crawls
  features/                Features page
  how-to-use/              Guide + hosting
  faq/                     FAQ
  dashboard/[id]/          Enterprise dashboard (20 sections)
  api/crawl/               POST start · GET list · GET [id] status/results
  api/export/[id]/         xlsx / csv / json export

components/
  SiteNav.tsx              Marketing nav + footer
  Dashboard.tsx            Dashboard shell, sidebar, real-time progress
  sections.tsx             All 20 dashboard sections
  DataTable.tsx            Searchable / sortable / paginated table
  SiteTree.tsx             Expandable site tree + page detail drawer
  ui.tsx                   Score ring, badges, stat cards, charts helpers
  ErrorBoundary.tsx        Per-section error isolation
  theme.tsx                Dark/light theme provider
```

---

## API reference

All routes are under `/api`. The crawl runs as a background job; poll for progress.

### `POST /api/crawl` — start a crawl

```jsonc
// request body
{
  "url": "example.com",     // required (scheme optional, https assumed)
  "maxPages": 60,            // optional, 5–300  (default 60)
  "maxDepth": 3,             // optional, 1–6    (default 3)
  "concurrency": 6,          // optional, 1–12   (default 6)
  "respectRobots": true      // optional         (default true)
}
```

```jsonc
// response
{ "id": "rpt_xx…", "domain": "example.com", "config": { … } }
```

### `GET /api/crawl` — list saved reports

Returns `{ reports: [{ id, domain, startedAt, phase, pages, overall }] }`.

### `GET /api/crawl/:id` — full report

Returns the complete `CrawlReport`. Add `?progress=1` for a lightweight progress-only payload
(used by the dashboard's live polling).

### `GET /api/export/:id` — export

- `?format=xlsx` → Excel workbook
- `?format=csv&sheet=pages` or `?format=csv&sheet=issues` → CSV
- `?format=json` (default) → full JSON

Example:

```bash
curl -X POST http://localhost:3000/api/crawl \
  -H 'Content-Type: application/json' \
  -d '{"url":"example.com","maxPages":20,"maxDepth":2}'
# → { "id": "rpt_abc123", ... }

curl "http://localhost:3000/api/crawl/rpt_abc123?progress=1"
curl -o report.xlsx "http://localhost:3000/api/export/rpt_abc123?format=xlsx"
```

---

## Configuration

| Setting | Where | Default | Notes |
| --- | --- | --- | --- |
| `maxPages` | crawl request | 60 | 5–300 |
| `maxDepth` | crawl request | 3 | 1–6 |
| `concurrency` | crawl request | 6 | 1–12 |
| `respectRobots` | crawl request | true | honour robots.txt disallow |
| `OPENAI_API_KEY` | `.env` | — | enables GPT recommendations |
| `OPENAI_MODEL` | `.env` | `gpt-4o-mini` | any chat-completions model |
| `PORT` | env | 3000 | server port in `npm run start` |

Crawl data is stored at `.data/reports/` (git-ignored).

---

## Hosting & deployment

SiteLens runs a background crawl job and writes files, so it needs **a long-running Node process**.

**Recommended:** a VPS, Render, Railway, Fly.io, or a container.

```bash
npm install
npm run build
npm run start        # listens on $PORT
```

**Serverless (e.g. Vercel):** the build works, but two caveats apply:
- Long crawls can exceed serverless function timeouts.
- The local JSON store is ephemeral on serverless filesystems.

For serverless or heavy production use, move crawls to a queue worker + a database (see below).

---

## Scaling to production

The codebase is intentionally structured so the heavy infra is opt-in:

| Concern | Today | Swap-in |
| --- | --- | --- |
| Job execution | in-process (`lib/runner.ts`) | Redis + BullMQ worker in a separate process |
| Storage | JSON on disk (`lib/store.ts`) | MongoDB or Postgres adapter (same 4 functions) |
| JS rendering | fast HTTP fetcher (`lib/crawler/fetcher.ts`) | Playwright/Puppeteer behind the `renderJs` flag |
| Caching | per-request | Redis cache layer in front of `store.ts` |

Because the UI only depends on the `store.ts` and API contracts, these can be swapped without
touching the dashboard.

---

## Tech stack

- **Next.js 14** (App Router) + **React 18** + **TypeScript**
- **TailwindCSS** + **Framer Motion** + **lucide-react** icons + **Recharts**
- **cheerio** for HTML parsing, native `fetch` for crawling
- **ExcelJS** for workbook generation
- **OpenAI** (optional) for AI generation

---

## Roadmap / what is wired but not yet live

To set accurate expectations, a few spec items are present as architecture seams rather than fully
live features:

- **Lighthouse / Core Web Vitals** — performance currently uses payload-based heuristics. Real
  Lighthouse scores need a headless-Chrome service.
- **JS rendering** — the `renderJs` flag is plumbed through; the Playwright/Puppeteer fetcher is the
  drop-in point.
- **Crawl scheduling / history / incremental rescans** — reports persist and list, but a cron/queue
  worker for scheduled rescans is not yet included.
- **GraphQL API** — REST is implemented; GraphQL is optional/future.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| "Trouble loading the report" on the dashboard | The dev/prod server isn't running — start it with `npm run dev` (or `npm run start`). The page auto-retries. |
| Report stuck on "analyzing" | External broken-link validation runs at the end of a crawl; large sites take longer. It finishes on its own. |
| A single section shows an error panel | The data loaded fine; only that view failed. Other sections still work — click **Retry** or switch sections. |
| No technologies detected | Some sites expose few signatures (e.g. a bare static page). This is expected, not an error. |
| AI says "Heuristic" not "GPT" | No `OPENAI_API_KEY` set, or the API call failed and fell back. Add a valid key in `.env` and restart. |
| Crawl returns few pages | Increase `maxPages`/`maxDepth`, or the site may block bots / require JS rendering. |

---

## FAQ

See the in-app **[/faq](http://localhost:3000/faq)** page. In short: no database is required to
start, no OpenAI key is required (heuristic fallback), you control crawl size, and it's hostable on
any long-running Node host.

---

Built as a modular, scalable foundation — fast, modern and agency-ready.
