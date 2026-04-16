# The Bounty Hunter

**Premium-domain lead generation through automated website auditing.**

Enter a keyword like `plumber` — the system generates premium domain variations (`plumber.com`, `plumbing.com`, `theplumber.com`, …), checks which are live, audits each site across 4 pillars, scores them 0–100, produces shareable audit reports and redesign previews, and drafts personalized outreach emails. Worst scores first, because those are the best opportunities.

You can also paste a domain directly like `lawyer.com` to audit a single site.

**Live demo:** [https://bounty-hunter-shameer.vercel.app](https://bounty-hunter-shameer.vercel.app)

---

## Why This Project

This is my submission for the **Model Jockey (AI Engineer)** role at Couple.com.

The thesis: short `.com` domains have real commercial value, but many sit behind outdated, broken, or parked websites. The Bounty Hunter finds those mismatches and turns them into leads — automatically, every day, via an OpenClaw-powered pipeline that runs the audits, creates Gmail drafts, and posts a Slack summary each morning.

This isn't a chatbot or a generic CRUD app. It's a production-ready automated pipeline with a real business use case, demonstrating the kind of multi-step, multi-model orchestration the Model Jockey role is about.

---

## Architecture

```
POST /api/audit { query }
  → Discoverer   — generates premium domain candidates from keyword
  → Resolver     — classifies each as live | redirect | parked | blocked | down
  → For live/redirect domains (in parallel):
      Scraper    — fetches homepage + sub-pages, extracts structured data
      Analyzer   — scores visual design (Claude Vision primary, heuristics fallback)
  → Scorer       — applies 4-pillar rubric (Identity, Contact, Links, Design)
  → Reporter     — structures audit data, resolves business name
  → Drafter      — generates personalized outreach email (Claude Haiku primary, template fallback)
  → Store        — persists lead for shareable report/preview links
  → Stream progress events back to UI via NDJSON
```

The pipeline is composed of 8 discrete skills that each do one thing well. They run in parallel where possible (`Promise.allSettled` for domain checks and scrape/analyze pairs) and stream real-time progress to the frontend.

---

## Model Selection

| Step | Model | Rationale |
|---|---|---|
| Domain discovery | None | Deterministic generation — no language task, zero cost |
| Scraping | None | Structured extraction — Cheerio + Playwright, not a language task |
| Visual design scoring | **Claude Haiku Vision** | Design quality is a visual judgment. Only a model can actually *see* the page. Haiku is used because perception doesn't require deep reasoning — a cheap model sees the same screenshot as an expensive one. Falls back to HTML/CSS heuristics if no API key. |
| Email drafting | **Claude Haiku** | Bounded, structured writing task. All the data is in hand — just needs fluent prose. Fast and cheap; Sonnet would be overkill. Falls back to a template-based draft. |
| Daily orchestration | **OpenClaw (Claude)** | Complex multi-step reasoning: read JSON results, decide what to draft, act on Gmail, compose a Slack summary. This is where the reasoning budget goes. |

This is the core Model Jockey principle: don't use an expensive model for a task a cheap one handles equally well. Vision scoring and email drafting cap at Haiku. The orchestration layer is where reasoning matters.

---

## Design Decisions

**Why code-driven domain generation instead of search APIs?** Premium domain hunting is about the domain name itself, not what Google returns. Generating `plumber.com`, `plumbing.com`, `theplumber.com` from the keyword "plumber" is deterministic, free, and targets exactly the right leads — a valuable domain with a weak website.

**Why Playwright as a fallback, not the primary scraper?** Most sites respond fine to a standard `fetch`. Launching a headless browser for every request is slow and resource-heavy. Playwright is reserved for sites that block automated access — giving full coverage without the cost. Same cost-aware routing as choosing which AI model to call.

**Why graceful fallbacks on every AI step?** The pipeline works at any budget. With an `ANTHROPIC_API_KEY`, you get Claude Vision design scoring and Claude Haiku email drafts. Without it, HTML/CSS heuristics and template emails kick in automatically. Every AI step produces real, usable output either way.

**Why file-backed storage?** For a demo, a JSON file is simpler than spinning up a database. The `store.js` module exposes `storeLead` / `getLead` / `getAllLeads` — swapping to Redis or Postgres is a drop-in replacement without touching any other code.

**Why NDJSON streaming instead of WebSockets?** Standard HTTP streaming (`ReadableStream`) works everywhere — no WebSocket server, no connection management, Vercel-compatible out of the box. Each line is a self-contained JSON event the client parses incrementally.

---

## Scoring Rubric

Each site is scored out of **100** across 4 pillars of **25 points** each.

| Pillar | Max | What It Checks |
|---|---|---|
| **Identity** | 25 | About content, visible business name, team/founder info, testimonials, certifications/years in business |
| **Contact** | 25 | Phone, email or contact form, physical address, dedicated contact page, map/directions |
| **Links** | 25 | Navigation depth, broken internal links, social links, footer utility links, broken external links |
| **Design** | 25 | Mobile viewport, visual quality (Claude Vision or heuristics), SSL, load time, accessibility basics |

**Grades:** A (85+) · B (70–84) · C (55–69) · D (40–54) · F (below 40)

**Special cases:** Parked and down domains get grade F (score 0) — the highest-opportunity leads. Blocked domains get a partial score with a "manual review needed" flag.

---

## API Surface

### `POST /api/audit`
Interactive UI endpoint. Streams NDJSON events.
```json
{ "query": "plumber" }
```
Events: `status` · `targets` · `progress` · `complete` · `error`

### `GET /api/cron` · `POST /api/cron`
Automation endpoint for OpenClaw or any scheduler. Returns a JSON summary with leads sorted worst-first, including email drafts, shareable report/preview URLs, and extracted contact info.

| Param | Description |
|---|---|
| `secret` | Auth token (compared against `CRON_SECRET` env var) |
| `keyword` | Specific keyword or domain to audit (optional) |
| `count` | Number of random keywords if no keyword given (default 1, max 5) |
| `demo` | Set `true` for public access — used by the landing page demo button |

### `GET /api/view/report?domain=...`
Self-contained HTML audit report for a stored lead.

### `GET /api/view/preview?domain=...`
Self-contained HTML redesign preview for a stored lead.

---

## Project Structure

```
src/app/
  api/audit/route.js            streaming audit endpoint
  api/cron/route.js             automation endpoint for OpenClaw
  api/view/report/route.js      shareable HTML audit report
  api/view/preview/route.js     shareable HTML redesign preview
  page.js                       dashboard shell
  layout.js                     root layout + metadata

src/components/
  SearchView.jsx                keyword input + mode tabs (Manual / Automated)
  AutomationDemo.jsx            live pipeline demo — calls /api/cron?demo=true
  LoadingState.jsx              progress bar + per-domain status
  LeadList.jsx                  sortable lead sidebar
  AuditReport.jsx               score bars + expandable findings
  EmailDraft.jsx                editable email + shareable links

src/lib/
  pipeline.js                   orchestrator — wires all 8 skills together
  store.js                      file-backed lead persistence (/tmp in production)
  keywords.js                   random keyword pool (250+ words)
  reportHtml.js                 self-contained audit report HTML generator
  sampleSiteHtml.js             redesign preview HTML generator
  skills/
    discoverer.js               Skill 0 — domain generation + live checks
    resolver.js                 Skill 1 — classify live/redirect/parked/blocked/down
    scraper.js                  Skill 2 — homepage + sub-page extraction
    browserFetch.js             Playwright fallback for blocked sites
    screenshotter.js            Playwright screenshot utility for vision model
    analyzer.js                 Skill 3 — Claude Vision scoring (heuristic fallback)
    scorer.js                   Skill 4 — 4-pillar rubric scoring
    reporter.js                 Skill 5 — report structuring + name resolution
    drafter.js                  Skill 6 — Claude Haiku email drafting (template fallback)
```

---

## Local Setup

```bash
git clone https://github.com/Shameer24/Bounty-Hunter.git
cd Bounty-Hunter
npm install
cp .env.example .env.local   # fill in CRON_SECRET and ANTHROPIC_API_KEY
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

If Playwright fails because Chromium is missing:
```bash
npx playwright install chromium
```

---

## Environment Variables

| Variable | Required | Purpose |
|---|---|---|
| `CRON_SECRET` | Production | Protects `/api/cron` from unauthorized access |
| `ANTHROPIC_API_KEY` | Recommended | Enables Claude Vision design scoring + Claude Haiku email drafting. Pipeline works without it — falls back to heuristics + templates. |
| `NEXT_PUBLIC_BASE_URL` | Optional | Fallback base URL for absolute links in cron responses |

---

## Automation with OpenClaw

The `/api/cron` endpoint is designed to be called by [OpenClaw](https://myclaw.ai) on a daily schedule. The recommended setup uses a **Cloudflare Tunnel** to expose the local app publicly — no paid hosting or deployment required. A startup script handles everything:

```bash
./start.sh
```

This starts the Next.js dev server and Cloudflare Tunnel in the background, then prints the public URL:

```
✓ Bounty Hunter is running
  Local:  http://localhost:3000
  Public: https://random-words.trycloudflare.com
```

MyClaw is configured to run `start.sh` automatically each morning — it reads the public URL from the script output, calls the cron endpoint, creates Gmail drafts per lead, and posts a Slack summary. No terminals needed.

Full setup: [openclaw-setup.md](./openclaw-setup.md)

---

## What I'd Build with More Time

- **Durable storage** — swap the file-backed store for Redis or a database so shareable links survive restarts and scale across instances
- **CRM integration** — push leads into HubSpot, Pipedrive, or Airtable
- **Email deliverability** — SMTP integration with open-rate tracking
- **Historical tracking** — re-audit domains weekly and show score trends over time
- **Browser-first scraping** — run all audits through Playwright for better coverage of JS-rendered sites

---

## Operational Notes

- Discovery is code-driven domain generation, not search-engine scraping
- The visual analyzer uses Claude Haiku Vision when an API key is present; falls back to HTML/CSS heuristics
- Some sites deliberately block automation — these return as `blocked` with partial results
- Email drafts include `[YOUR NAME]`, `[YOUR COMPANY]` placeholders — review before sending
- Shareable report/preview links work as long as the app is running; swap `store.js` for durable storage in production
