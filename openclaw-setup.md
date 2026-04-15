# Bounty Hunter — OpenClaw Automation Setup

## Overview

OpenClaw calls your deployed Bounty Hunter API, gets audit leads for random or user-specified keywords, and creates Gmail drafts for review.

This repo now hunts premium domain variations from a keyword instead of searching for local businesses. A request like `plumber` can fan out into domains such as `plumber.com`, `plumbing.com`, and `theplumber.com`, then audit whichever ones are live.

---

## 1. Deploy Bounty Hunter

Deploy to Vercel or any Node.js host that can run Next.js and Playwright:

```bash
vercel --prod
```

Note your deployed URL (e.g. `https://bounty-hunter-xxx.vercel.app`).

If your environment does not already have Playwright browser binaries available, install Chromium during setup:

```bash
npx playwright install chromium
```

Set environment variable in Vercel dashboard:
- `CRON_SECRET` — any random string (e.g. `bh_s3cr3t_abc123`). Protects the cron endpoint.
- `NEXT_PUBLIC_BASE_URL` — optional fallback origin for absolute report/preview links.

---

## 2. Test the Cron Endpoint

```
# Random keyword — picks from the built-in word pool automatically
GET https://your-app.vercel.app/api/cron?secret=YOUR_SECRET

# Your own keyword
GET https://your-app.vercel.app/api/cron?secret=YOUR_SECRET&keyword=plumber

# Direct domain audit
GET https://your-app.vercel.app/api/cron?secret=YOUR_SECRET&keyword=lawyer.com

# Multiple random keywords in one run (max 5)
GET https://your-app.vercel.app/api/cron?secret=YOUR_SECRET&count=3
```

Returns JSON:
```json
{
  "keywords": ["falcon"],
  "date": "2026-04-15",
  "total": 4,
  "leads": [
    {
      "keyword": "falcon",
      "domain": "falcon.com",
      "business_name": "Falcon",
      "grade": "D",
      "score": 32,
      "email_subject": "falcon.com — quick website audit",
      "email_body": "Hi, ...",
      "report_url": "https://your-app.vercel.app/api/view/report?domain=falcon.com",
      "preview_url": "https://your-app.vercel.app/api/view/preview?domain=falcon.com",
      "contact": { "email": "info@falcon.com", "phone": null }
    }
  ]
}
```

---

The cron route also accepts `POST` with the same fields in JSON:

```json
{ "secret": "YOUR_SECRET", "keyword": "plumber" }
```

## 3. Configure OpenClaw

In your MyClaw dashboard, create a new **Scheduled Task**:

**Schedule:** Daily at 7:00 AM (or your preferred time)

**OpenClaw Prompt:**

```
You are my lead generation assistant. Every morning, do the following:

1. Call this URL to get today's audit leads:
   GET https://YOUR_APP_URL/api/cron?secret=YOUR_CRON_SECRET&count=3

   This audits 3 random keywords worth of premium domains. Each keyword
   generates multiple domain variations (keyword.com, keyword.net, thekeyword.com, etc.)
   and audits every live one.

2. Parse the JSON response. For each lead in the "leads" array:

   a. Create a Gmail draft with:
      - To: the lead's contact.email (if available, leave blank if null)
      - Subject: the lead's email_subject
      - Body: the lead's email_body
      
   b. If no email was found but a phone is available, note it in the summary.

3. After processing all leads, send me a summary message:
   - Keywords audited today
   - How many domains found and audited
   - How many Gmail drafts created
   - Top 3 best opportunities (lowest score = most room for improvement)
   - Any leads needing manual contact lookup

Keep the summary short and scannable.
```

**Required MyClaw Integrations:**
- Gmail (for creating drafts)
- WhatsApp / Telegram / etc. (for the morning summary)

---

## 4. Two Input Modes

### Random mode (default)
Omit the `keyword` param. The system picks from a broad built-in word pool spanning services, tech, food, nature, lifestyle, real estate, abstract brand words, and more. No repeats within a server lifecycle.

Use `count=N` (max 5) to audit multiple random keywords per run.

### User-fed mode
Send a keyword or a specific domain:
```
GET /api/cron?secret=...&keyword=dentist
GET /api/cron?secret=...&keyword=lawyer.com
```

You can also message OpenClaw directly: *"Run a bounty hunt for 'wedding'"* and have it call the endpoint with that keyword.

---

## 5. Your Daily Workflow

1. **Morning**: OpenClaw runs automatically, audits random domains, creates Gmail drafts
2. **Summary**: You get a message with the day's leads and top opportunities
3. **Review**: Open Gmail drafts, click the report/preview links to verify
4. **Personalize**: Replace `[YOUR NAME]`, `[YOUR COMPANY]`, etc. with your details
5. **Send**: Hit send on the promising ones
6. **Ad-hoc**: Message OpenClaw anytime with a specific keyword to run on demand

---

## 6. Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `CRON_SECRET` | Production | Auth token for `/api/cron` (if unset, cron route is open in dev mode) |
| `NEXT_PUBLIC_BASE_URL` | No | Fallback base URL if auto-detection fails |

---

## 7. Operational Notes

- **Start with count=1** to verify everything works, then scale up to 3-5
- **Parked/down domains get grade F** — these are great outreach targets since the domain is premium but wasted
- **Blocked domains** return partial results instead of being marked dead. These usually need manual follow-up or a richer browser audit.
- **The word pool is broad** — you'll get everything from "lawyer" to "falcon" to "zenith". This casts a wide net for premium domains with weak websites.
- **The report and preview links depend on stored lead payloads.** Locally they are written to `.bounty-hunter-leads.json`; on serverless they can disappear across cold starts or instance changes.
- **For durable share links**, replace the file-backed store with Redis, KV, or a database.
- **Ad-hoc runs**: tell OpenClaw *"Hunt for 'sushi'"* and have it call the endpoint with that keyword
