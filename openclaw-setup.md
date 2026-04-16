# Bounty Hunter — Automation Setup

**MyClaw manages everything** — it starts the app, opens the tunnel, gets the public URL, runs the pipeline, creates Gmail drafts, and posts the Slack summary. You don't open a terminal.

---

## 1. One-time Setup

Clone the repo and install dependencies:

```bash
git clone https://github.com/Shameer24/Bounty-Hunter.git
cd Bounty-Hunter
npm install
cp .env.example .env.local
```

Fill in `.env.local`:
```
CRON_SECRET=bh_abc123xyz
ANTHROPIC_API_KEY=sk-ant-...
```

Install Chromium for Playwright (used as fallback scraper):
```bash
npx playwright install chromium
```

Make the startup script executable:
```bash
chmod +x start.sh
```

---

## 2. Connect Gmail + Slack to MyClaw

**Gmail:**
1. MyClaw dashboard → **Integrations** → **Gmail** → **Connect**
2. Authorize with your Google account
3. Grant permission to create drafts

**Slack:**
1. MyClaw dashboard → **Integrations** → **Slack** → **Connect**
2. Authorize your workspace
3. Create a `#leads` channel for daily summaries

---

## 3. Create the Scheduled Task in MyClaw

In MyClaw → **Scheduled Tasks** → **New Task**

**Schedule:** Daily at 8:00 AM

**Task prompt** (replace the path and secret with your values):

```
You are my daily lead generation assistant for The Bounty Hunter.

Every morning, follow these steps in order:

STEP 1 — Start the app and get the public URL
Run this shell script on my computer:
  /path/to/Bounty-Hunter/start.sh

Wait for it to finish. It will print a line like:
  Public: https://random-words.trycloudflare.com

Extract that URL. If the script fails or no URL appears, stop and notify me on Slack.

STEP 2 — Fetch today's leads
Make a GET request to:
  {PUBLIC_URL}/api/cron?secret=bh_abc123xyz&count=3

This audits 3 random keywords. Each one generates premium .com domain variants,
checks which are live, scrapes and scores each site across 4 pillars (Identity,
Contact, Links, Design), and drafts a personalized outreach email via Claude Haiku.

STEP 3 — Create Gmail drafts
For each lead in the "leads" array:
  - To: lead.contact.email (leave blank if null)
  - Subject: lead.email_subject
  - Body: lead.email_body
  (Body contains [YOUR NAME] / [YOUR COMPANY] placeholders — leave them as-is)

STEP 4 — Post summary to Slack (#leads channel)
Short, scannable message:
  ✦ Date + keywords audited today
  ✦ Total domains found and graded
  ✦ Top 3 opportunities (lowest score = worst site = best lead):
      Domain | Grade | Score/100 | Biggest issue
  ✦ Gmail drafts created: N
  ✦ Leads needing manual contact lookup (no email found): list them
```

Save and enable the task.

---

## 4. Ad-hoc On-Demand Runs

Message MyClaw directly at any time:

> "Run a bounty hunt for 'wedding photographer'"

It starts the app (if not already running), calls the cron endpoint with that keyword, creates the Gmail draft, and confirms.

Or for a specific domain:

> "Audit lawyer.com for me"

---

## 5. Your Daily Workflow

1. **8 AM** — MyClaw starts your local app, opens the tunnel, audits domains
2. **Check Slack** — read the `#leads` summary
3. **Open Gmail** — review the drafts, click the report/preview links
4. **Personalize** — fill in `[YOUR NAME]`, `[YOUR COMPANY]`, etc.
5. **Send** the promising ones

---

## 6. How the Pipeline Works

```
start.sh
  → npm run dev          (Next.js app on localhost:3000)
  → cloudflared tunnel   (exposes it publicly, prints URL)

MyClaw calls: GET {tunnel-url}/api/cron?secret=...&count=3
  → Discoverer   — generates premium domain variants from keyword
  → Resolver     — live | parked | blocked | down
  → Scraper      — homepage + sub-pages (Playwright fallback for blocked sites)
  → Analyzer     — Claude Haiku Vision design scoring (heuristics fallback)
  → Scorer       — 4-pillar rubric: Identity, Contact, Links, Design
  → Drafter      — Claude Haiku personalized email (template fallback)
  → Returns JSON with leads, grades, email drafts, report/preview links

MyClaw → Gmail drafts
MyClaw → Slack summary
```

---

## 7. Operational Notes

- **Tunnel URL changes on each start** — that's fine, MyClaw reads it fresh from the script output each morning
- **ANTHROPIC_API_KEY** — enables Claude Haiku Vision + Claude Haiku email drafting. Without it, the pipeline falls back to heuristics + templates. Both paths produce real output
- **Parked / down domains score 0** — highest-opportunity leads: premium domain, no usable website behind it
- **Blocked domains score ~50** — live site with bot protection; worth a manual follow-up
- **Report + preview links** work as long as the app is running locally
- **To stop everything:** `pkill -f "next dev"; pkill -f "cloudflared tunnel"`
