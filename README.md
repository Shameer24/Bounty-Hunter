# 🎯 The Bounty Hunter

Automated lead generation tool. Type a query like **"plumbers in Chicago"** — get 5–10 audited leads with scores, reports, and ready-to-send email drafts.

## Quick Start

```bash
npm install
npm run dev
# Open http://localhost:3000
```

## How It Works

1. Enter a query (e.g., "dentists in Miami")
2. The agent discovers 5–10 local businesses via web search
3. Each site is audited against 4 pillars: **Identity**, **Contact**, **Links**, **Design**
4. Results are scored 0–100 and ranked (worst first = best leads)
5. Each lead gets a personalized email draft ready to send

## Scoring (100 pts)

| Pillar | Points | What It Measures |
|---|---|---|
| Identity | 25 | About page, team info, testimonials, certifications |
| Contact | 25 | Phone, email, address, contact page, map |
| Links & Nav | 25 | Navigation, broken links, social, footer |
| Design & UX | 25 | Mobile, SSL, load speed, accessibility |

## Deploy to Vercel

```bash
npx vercel
```

No environment variables required for basic usage.

### Optional: Better Search Results

Set `SERP_API_KEY` for more reliable business discovery (free tier: 100 searches/month at [serpapi.com](https://serpapi.com)).

## Tech Stack

- **Frontend**: Next.js 14 + Tailwind CSS
- **Backend**: Next.js API route (streaming NDJSON)
- **Search**: DuckDuckGo HTML (default) or SerpAPI
- **Scraping**: Cheerio
- **No database, no auth, no SMTP**

## Architecture

```
POST /api/audit { query }
  → Skill 0: Discover businesses (web search)
  → For each target (parallel):
      Skill 1: Resolve domain
      Skill 2: Scrape site     ╮ parallel
      Skill 3: Analyze design  ╯
      Skill 4: Score (4-pillar rubric)
      Skill 5: Generate report ╮ parallel
      Skill 6: Draft email     ╯
  → Aggregate, sort by score ascending
  → Stream results to frontend
```
