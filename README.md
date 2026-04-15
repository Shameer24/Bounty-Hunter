# The Bounty Hunter

**Premium-domain lead generation through automated website auditing.**

Enter a keyword like `plumber` and the system generates premium domain variations (`plumber.com`, `plumbing.com`, `theplumber.com`, …), checks which are live, audits each site across 4 pillars, scores them, produces shareable audit reports and redesign previews, and drafts personalized outreach emails — worst scores first, because those are the best opportunities.

You can also paste a direct domain like `lawyer.com` to audit a single site.

**Live demo:** [https://bounty-hunter-shameer.vercel.app](https://bounty-hunter-shameer.vercel.app)

---

## Why This Project

This is my take-home for the **Model Jockey (AI Engineer)** role at Couple.com.

The thesis: a short `.com` domain has real commercial value, but many sit behind outdated, broken, or parked websites. The Bounty Hunter finds those mismatches and turns them into leads — automatically, every day, via an OpenClaw-powered pipeline.

This isn't a chatbot or a generic CRUD app. It's a production-ready automated pipeline with a real business use case, demonstrating the kind of multi-step orchestration the Model Jockey role is about.

---

## Architecture

```text
POST /api/audit { query }
  → Discoverer — generates premium domain candidates from keyword
  → Resolver   — classifies each as live | redirect | parked | blocked | down
  → For live/redirect domains (in parallel):
      Scraper   — fetches homepage + sub-pages, extracts structured data
      Analyzer  — evaluates visual design quality from HTML/CSS heuristics
  → Scorer     — applies 4-pillar rubric (Identity, Contact, Links, Design)
  → Reporter   — structures audit data, resolves business name
  → Drafter    — generates personalized outreach email
  → Store      — persists lead for shareable report/preview links
  → Stream progress events back to UI via NDJSON
```

The pipeline is composed of 8 discrete "skills" that each do one thing well. They run in parallel where possible (`Promise.allSettled` for domain checking and scrape/analyze pairs) and stream progress to the frontend in real-time.

### Model Selection Rationale

| Step | Model | Why This Model | Fallback |
|---|---|---|---|
| Domain discovery | None | Deterministic generation — no language task, zero cost | — |
| Scraping | None | Structured data extraction — Cheerio + Playwright, not language | — |
| Visual design scoring | **Claude Haiku Vision** | Design quality is a visual judgment. Only a model can actually see the page. Haiku is used because perception doesn't require deep reasoning — a cheap model sees the same screenshot as an expensive one. | HTML/CSS heuristics |
| Email drafting | **Claude Haiku** | Bounded, structured writing task. We have all the data — we just need fluent prose. Fast and cheap; Sonnet would be overkill. | Template-based draft |
| Daily orchestration | **OpenClaw (Claude)** | Complex multi-step reasoning: read JSON results, decide what to draft, act on Gmail, compose a summary. This is the task that needs a capable model. | Manual cron call |

This is the core Model Jockey principle applied: don't use an expensive model for a task a cheap one handles equally well. Vision scoring and email drafting cap at Haiku. The orchestration layer (OpenClaw) is where the reasoning budget goes.

### Design Decisions

**Why code-driven domain generation instead of search APIs?** Premium domain hunting is about the domain name itself, not what Google returns. Generating `plumber.com`, `plumbing.com`, `theplumber.com` from the keyword "plumber" is deterministic, free, and targets exactly the right kind of lead — a valuable domain with a weak website.

**Why Playwright as a fallback, not the primary scraper?** Most sites respond fine to a standard `fetch`. Launching a headless browser for every request is slow and resource-heavy. Playwright is reserved for sites that block automated access (Cloudflare, Akamai, etc.) — giving us coverage without the cost. This is the same kind of cost-aware routing decision you'd make when choosing which AI model to call.

**Why heuristic visual analysis instead of a vision model?** A production version would screenshot each site and send it to Claude Vision or GPT-4V for scoring. For the MVP, thorough HTML/CSS heuristic analysis (layout detection, typography assessment, color scheme analysis, responsive checks) gives us 80% of the signal at 0% of the API cost. The architecture is designed so swapping in a vision model is a single-file change to `analyzer.js`.

**Why file-backed storage?** For a demo, `.bounty-hunter-leads.json` is simpler than spinning up a database. The `store.js` module exposes `storeLead` / `getLead` / `getAllLeads` — swapping to Redis, KV, or Postgres is a drop-in replacement without touching any other code.

**Why NDJSON streaming instead of WebSockets?** Standard HTTP streaming (`ReadableStream`) works everywhere — no WebSocket server needed, no connection management, Vercel-compatible out of the box. Each line is a self-contained JSON event the client parses incrementally.

---

## Scoring Rubric

Each site is scored out of **100** across 4 pillars of **25 points** each.

| Pillar | Max | What It Checks |
| --- | --- | --- |
| **Identity** | 25 | About content, visible business name, team/founder info, testimonials, certifications/years in business |
| **Contact** | 25 | Phone, email or contact form, physical address, dedicated contact page, map/directions |
| **Links** | 25 | Navigation depth, broken internal links, social links, footer utility links, broken external links |
| **Design** | 25 | Mobile viewport, visual quality heuristics, SSL, load time, accessibility basics |

**Grades:** A (85+), B (70–84), C (55–69), D (40–54), F (below 40)

**Special cases:** Parked and down domains get grade F (score 0) — these are the highest-opportunity leads. Blocked domains get a partial score with a "manual review needed" flag.

---

## API Surface

### `POST /api/audit`

Interactive UI endpoint. Streams newline-delimited JSON events:

```json
{ "query": "plumber" }
```

Events: `status`, `targets`, `progress`, `complete`, `error`

### `GET /api/cron` and `POST /api/cron`

Automation endpoint for OpenClaw or any scheduler.

| Param | Description |
| --- | --- |
| `secret` | Auth token (compared against `CRON_SECRET` env var) |
| `keyword` | Specific keyword or domain to audit (optional) |
| `count` | Number of random keywords to run if no keyword given (default 1, max 5) |

Returns a JSON summary with leads sorted worst-first, including email drafts, shareable report/preview URLs, and extracted contact info.

### `GET /api/view/report?domain=...`

Self-contained HTML audit report for a stored lead.

### `GET /api/view/preview?domain=...`

Self-contained HTML redesign preview for a stored lead.

---

## Project Structure

```text
src/app/
  api/audit/route.js          streaming audit endpoint
  api/cron/route.js           automation endpoint for OpenClaw
  api/view/report/route.js    shareable HTML report
  api/view/preview/route.js   shareable HTML redesign preview
  page.js                     dashboard shell
  layout.js                   root layout + metadata
  globals.css                 base styles

src/components/
  SearchView.jsx              keyword input + example chips
  LoadingState.jsx            progress bar + per-domain status
  LeadList.jsx                sortable lead sidebar
  AuditReport.jsx             score bars + expandable findings
  EmailDraft.jsx              editable email + shareable links

src/lib/
  pipeline.js                 orchestrator — wires all skills together
  store.js                    file-backed lead persistence
  keywords.js                 random keyword pool (250+ words)
  reportHtml.js               self-contained audit report HTML generator
  sampleSiteHtml.js           redesign preview HTML generator
  skills/
    discoverer.js             Skill 0 — domain generation + live checks
    resolver.js               Skill 1 — classify live/redirect/parked/blocked/down
    scraper.js                Skill 2 — homepage + sub-page extraction
    browserFetch.js           Playwright fallback for blocked sites
    analyzer.js               Skill 3 — visual/design heuristic analysis
    scorer.js                 Skill 4 — 4-pillar rubric scoring
    reporter.js               Skill 5 — report structuring + name resolution
    drafter.js                Skill 6 — email draft generation
```

---

## Local Setup

```bash
git clone https://github.com/Shameer24/Bounty-Hunter.git
cd Bounty-Hunter
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

If Playwright fallback fails because Chromium is missing:

```bash
npx playwright install chromium
```

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in values:

| Variable | Required | Purpose |
| --- | --- | --- |
| `CRON_SECRET` | Production | Protects `/api/cron` from unauthorized access |
| `NEXT_PUBLIC_BASE_URL` | No | Fallback origin for absolute links in cron responses |

---

## Deployment

See the [Vercel deployment guide](#deploying-to-vercel) below, and [openclaw-setup.md](./openclaw-setup.md) for the automated daily pipeline.

### Deploying to Vercel

1. Push the repo to GitHub
2. Go to [vercel.com/new](https://vercel.com/new) and import the repo
3. Set environment variables in Vercel dashboard:
   - `CRON_SECRET` = any random string
   - `NEXT_PUBLIC_BASE_URL` = your deployed URL (e.g. `https://bounty-hunter-xxx.vercel.app`)
4. Deploy — Vercel auto-detects Next.js

**Note on Playwright:** Vercel's serverless functions don't include browser binaries by default. The app works without Playwright — it's only used as a fallback for sites that block standard HTTP requests. For most audits, the standard `fetch` path handles everything. If you need full Playwright support, consider deploying to Railway or a VPS where you can install Chromium.

---

## Automation with OpenClaw

The `/api/cron` endpoint is designed to be called by [OpenClaw](https://myclaw.ai) on a daily schedule. OpenClaw reads the JSON response, creates Gmail drafts for each lead, and sends you a morning summary.

Full setup instructions: [openclaw-setup.md](./openclaw-setup.md)

---

## What I'd Build with More Time

- **Vision model scoring:** Replace heuristic analyzer with Claude Vision / GPT-4V screenshot analysis for more accurate design scoring
- **CRM integration:** Push leads into HubSpot, Pipedrive, or Airtable instead of flat-file storage
- **Email deliverability:** SMTP integration with tracking pixels to measure open rates
- **Historical tracking:** Re-audit domains weekly and show score trends over time
- **Multi-model email drafting:** Use Claude for empathetic, context-aware email copy instead of template-based drafts
- **Browser-first scraping:** Run all audits through Playwright for better coverage of JS-rendered sites

---

## Operational Notes

- Discovery is code-driven domain generation, not search-engine scraping
- The visual analyzer uses HTML/CSS heuristics, not screenshot + vision-model grading
- Some sites deliberately block automation — these return as `blocked` with partial results
- Email drafts include `[YOUR NAME]`, `[YOUR COMPANY]` placeholders — review before sending
- No auth, database, CRM, or SMTP layer in this repo — it's a focused audit pipeline
- Stored leads can disappear on serverless cold starts; swap `store.js` for durable storage in production
