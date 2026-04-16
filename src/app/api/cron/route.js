/**
 * GET /api/cron
 * POST /api/cron
 *
 * Automation endpoint for OpenClaw / scheduled tasks.
 *
 * Two modes:
 *   1. User-fed:  pass a keyword or domain via `keyword` param
 *   2. Random:    omit keyword — picks a random word from a large pool
 *
 * Returns a JSON summary of all leads — domain, grade, score,
 * top issues, email draft, and shareable links — ready for
 * OpenClaw to compose Gmail drafts.
 *
 * Query params (GET) or body fields (POST):
 *   keyword  — specific word or domain to audit (optional)
 *   count    — how many random keywords to run if no keyword given (default 1, max 5)
 *   secret   — auth token (set CRON_SECRET in .env.local)
 *
 * Examples:
 *   GET  /api/cron?secret=abc123
 *   GET  /api/cron?secret=abc123&keyword=plumber
 *   GET  /api/cron?secret=abc123&count=3
 *   POST /api/cron  { "secret": "abc123", "keyword": "dentist" }
 *   POST /api/cron  { "secret": "abc123", "count": 3 }
 */

import { runPipeline } from '@/lib/pipeline';
import { getRandomKeyword } from '@/lib/keywords';

// 60s is safe on all Vercel tiers. Bump to 300 on Pro for count=5 runs.
export const maxDuration = 60;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  return handleCron({
    secret: searchParams.get('secret'),
    keyword: searchParams.get('keyword'),
    count: parseInt(searchParams.get('count')) || 1,
    demo: searchParams.get('demo') === 'true',
  }, request);
}

export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    // allow empty body
  }
  return handleCron({
    secret: body.secret,
    keyword: body.keyword,
    count: parseInt(body.count) || 1,
    demo: body.demo === true,
  }, request);
}

async function handleCron({ secret, keyword, count, demo }, request) {
  // Demo mode — publicly accessible, capped at 1 keyword, used by the landing page
  if (!demo) {
    // Auth check — skip if CRON_SECRET is not set (dev mode)
    const expectedSecret = process.env.CRON_SECRET;
    if (expectedSecret && secret !== expectedSecret) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  // Demo mode caps at 1 keyword regardless of what was requested
  if (demo) count = 1;

  const baseUrl = getBaseUrl(request);

  // Build the list of keywords to audit
  let keywords;
  if (keyword) {
    // User-fed mode — single keyword or domain
    keywords = [keyword.trim()];
  } else {
    // Random mode — pick N random words
    const n = Math.min(Math.max(count, 1), 5);
    keywords = [];
    for (let i = 0; i < n; i++) {
      keywords.push(getRandomKeyword());
    }
  }

  const allLeads = [];
  const errors = [];

  for (const kw of keywords) {
    const emit = () => {}; // silent — no streaming needed for API
    try {
      const leads = await runPipeline(kw, emit);
      allLeads.push(...leads.map((lead) => formatLead(lead, kw, baseUrl)));
    } catch (err) {
      errors.push({ keyword: kw, error: err.message });
    }
  }

  // Sort all leads by score ascending (worst sites = best opportunities first)
  allLeads.sort((a, b) => a.score - b.score);

  return Response.json({
    keywords,
    date: new Date().toISOString().slice(0, 10),
    total: allLeads.length,
    errors: errors.length > 0 ? errors : undefined,
    leads: allLeads,
  });
}

function formatLead(lead, keyword, baseUrl) {
  return {
    keyword,
    domain: lead.domain,
    business_name: lead.business_name,
    grade: lead.grade,
    score: lead.total_score,
    top_issues: lead.top_issues || [],
    recommendations: lead.recommendations || [],
    email_subject: lead.email_subject,
    email_body: (lead.email_body || '').replace(/\[YOUR_SITE_URL\]/g, baseUrl),
    report_url: `${baseUrl}/api/view/report?domain=${encodeURIComponent(lead.domain)}`,
    preview_url: `${baseUrl}/api/view/preview?domain=${encodeURIComponent(lead.domain)}`,
    contact: {
      email: lead.to_email || null,
      phone: lead.scraped?.contact_info?.phones_found?.[0] || null,
    },
  };
}

function getBaseUrl(request) {
  const host = request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto') || 'https';
  if (host) return `${proto}://${host}`;
  return process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
}
