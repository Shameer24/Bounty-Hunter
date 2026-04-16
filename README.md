# The Bounty Hunter

**Premium-domain lead generation through automated website auditing.**

Enter a keyword like `plumber` — the system generates premium domain variations (`plumber.com`, `plumbing.com`, `theplumber.com`, …), checks which are live, audits each site across 4 pillars, scores them 0–100, produces shareable audit reports and redesign previews, and drafts personalized outreach emails. Worst scores first, because those are the best opportunities.

You can also paste a domain directly like `lawyer.com` to audit a single site.

---

## Why This Project

This is my submission for the **Model Jockey (AI Engineer)** role at Couple.com.

The thesis: short `.com` domains have real commercial value, but many sit behind outdated, broken, or parked websites. The Bounty Hunter finds those mismatches and turns them into leads — automatically, every day, via an OpenClaw-powered pipeline that runs the audits, creates Gmail drafts, and posts a Slack summary each morning.

This isn't a chatbot or a generic CRUD app. It's a production-ready automated pipeline with a real business use case, demonstrating the kind of multi-step, multi-model orchestration the Model Jockey role is about.

---

## The 8-Step Pipeline

Each audit runs through 8 discrete skills in sequence, with parallelism where possible:

```
Keyword / Domain
      │
      ▼
┌─────────────────────────────────────────────────────────────┐
│  Skill 0 — Discoverer                                       │
│  Generates premium domain variants from keyword             │
│  e.g. "plumber" → plumber.com, plumbing.com, theplumber.com │
│  Checks each for a live HTTP response (batched, parallel)   │
└──────────────────────────┬──────────────────────────────────┘
                           │  live domains only
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  Skill 1 — Resolver                                         │
│  Classifies each domain:                                    │
│  live | redirect | parked | blocked | down                  │
│  Parked/down → grade F immediately (best leads)             │
└──────────────────────────┬──────────────────────────────────┘
                           │  live / redirect only
                    ┌──────┴──────┐
                    │             │  (parallel per domain)
                    ▼             ▼
        ┌───────────────┐ ┌───────────────────────────────┐
        │  Skill 2      │ │  Skill 3                      │
        │  Scraper      │ │  Analyzer                     │
        │  Fetches      │ │  Visual design scoring        │
        │  homepage +   │ │  Primary: Claude Haiku Vision │
        │  sub-pages,   │ │  (real screenshot → model)    │
        │  extracts     │ │  Fallback: HTML/CSS heuristics│
        │  structured   │ └───────────────────────────────┘
        │  data         │
        └───────┬───────┘
                │
                └──────────────┐
                               ▼
┌─────────────────────────────────────────────────────────────┐
│  Skill 4 — Scorer                                           │
│  4-pillar rubric: Identity · Contact · Links · Design       │
│  25 pts each → total 0–100, grade A–F                       │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  Skill 5 — Reporter                                         │
│  Structures audit data into a clean JSON report             │
│  Resolves best available business name                      │
│  Extracts top issues + recommendations                      │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  Skill 6 — Drafter                                          │
│  Primary: Claude Haiku — personalized cold email            │
│  Fallback: template-based draft                             │
│  Both paths: specific findings, soft CTA, placeholders      │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  Skill 7 — Store                                            │
│  Persists lead to file store (JSON / /tmp in production)    │
│  Powers shareable /api/view/report and /api/view/preview    │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
              Structured lead returned
              (domain, grade, score, top issues,
               email draft, report URL, preview URL,
               contact info)
```

Progress streams back to the UI in real-time via NDJSON. Skills 2 and 3 run in parallel per domain. Domains run in parallel via `Promise.allSettled`.

---

## Model Selection

| Step | Model | Rationale |
|---|---|---|
| Domain discovery | None | Deterministic generation — no language task, zero cost |
| Scraping | None | Structured extraction — Cheerio + Playwright, not a language task |
| Visual design scoring | **Claude Haiku Vision** | Design quality is a visual judgment. Only a model can actually *see* the page. Haiku is used because perception doesn't require deep reasoning — a cheap model sees the same screenshot as an expensive one. Falls back to HTML/CSS heuristics if no API key. |
| Email drafting | **Claude Haiku** | Bounded, structured writing task. All the data is in hand — just needs fluent prose. Fast and cheap; Sonnet would be overkill. Falls back to a template-based draft. |
| Daily orchestration | **OpenClaw (Claude)** | Complex multi-step reasoning: read JSON results, decide what to draft, act on Gmail, compose a Slack summary. This is where the reasoning budget goes. |

This is the core Model Jockey principle: don't use an expensive model for a task a cheap one handles equally well. Every AI step has a fallback — the pipeline produces real, usable output at any budget level.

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

Parked and down domains get grade F (score 0) — the highest-opportunity leads. Blocked domains get a partial score with a manual review flag.

---

## API Surface

### `POST /api/audit`
Interactive UI endpoint. Streams NDJSON events.
```json
{ "query": "plumber" }
```
Events: `status` · `targets` · `progress` · `complete` · `error`

### `GET /api/cron` · `POST /api/cron`
Automation endpoint for OpenClaw. Returns JSON with leads sorted worst-first — email drafts, report/preview URLs, contact info.

| Param | Description |
|---|---|
| `secret` | Auth token (compared against `CRON_SECRET` env var) |
| `keyword` | Specific keyword or domain (optional) |
| `count` | Number of random keywords if no keyword given (default 1, max 5) |
| `demo` | `true` for public access — used by the landing page demo button |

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

src/components/
  SearchView.jsx                keyword input + mode tabs (Manual / Automated)
  AutomationDemo.jsx            live pipeline demo — calls /api/cron?demo=true
  LoadingState.jsx              progress bar + per-domain status
  LeadList.jsx                  sortable lead sidebar
  AuditReport.jsx               score bars + expandable findings
  EmailDraft.jsx                editable email + shareable links

src/lib/
  pipeline.js                   orchestrator — wires all 8 skills together
  store.js                      file-backed lead persistence
  keywords.js                   random keyword pool (250+ words)
  reportHtml.js                 audit report HTML generator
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

start.sh                        starts app + Cloudflare Tunnel, prints public URL
```

---

## Local Setup

```bash
git clone https://github.com/Shameer24/Bounty-Hunter.git
cd Bounty-Hunter
npm install
npx playwright install chromium
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

| Variable | Required | Purpose |
|---|---|---|
| `CRON_SECRET` | Yes | Protects `/api/cron` from unauthorized access |
| `ANTHROPIC_API_KEY` | Recommended | Enables Claude Vision + Claude Haiku. Pipeline works without it — falls back to heuristics + templates. |
| `NEXT_PUBLIC_BASE_URL` | Optional | Fallback base URL for absolute links in cron responses |

---

## Automation with OpenClaw

`start.sh` starts the app and opens a Cloudflare Tunnel in one command — no deployment or hosting required:

```bash
./start.sh
```

Output:
```
✓ Bounty Hunter is running
  Local:  http://localhost:3000
  Public: https://random-words.trycloudflare.com
```

OpenClaw runs `start.sh` automatically each morning, reads the public URL, calls the cron endpoint, creates Gmail drafts per lead, and posts a Slack summary. Full setup: [openclaw-setup.md](./openclaw-setup.md)

---

## What I'd Build with More Time

- **Durable storage** — swap the file store for Redis or a database so shareable links survive restarts
- **CRM integration** — push leads into HubSpot, Pipedrive, or Airtable
- **Email deliverability** — SMTP with open-rate tracking
- **Historical tracking** — re-audit domains weekly, show score trends over time
- **Browser-first scraping** — run all audits through Playwright for better JS-rendered site coverage
