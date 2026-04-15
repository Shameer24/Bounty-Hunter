/**
 * Pipeline Orchestrator
 */

import { discover } from './skills/discoverer.js';
import { resolve } from './skills/resolver.js';
import { scrape } from './skills/scraper.js';
import { analyze } from './skills/analyzer.js';
import { score } from './skills/scorer.js';
import { generateReport } from './skills/reporter.js';
import { draftEmail } from './skills/drafter.js';
import { storeLead } from './store.js';

export async function runPipeline(query, emit) {
  emit({ type: 'status', message: 'Finding premium domains...' });

  let discovery;
  try {
    discovery = await discover(query);
  } catch (err) {
    emit({ type: 'error', message: err.message });
    return [];
  }

  const targets = discovery.targets;
  emit({
    type: 'targets',
    count: targets.length,
    targets: targets.map(t => ({ business_name: t.business_name, domain: t.domain })),
  });

  if (targets.length === 0) {
    emit({ type: 'error', message: 'No live domains found for that keyword. Try another word or paste a specific domain.' });
    return [];
  }

  emit({ type: 'status', message: `Auditing ${targets.length} domain${targets.length === 1 ? '' : 's'}...` });

  let completed = 0;
  const results = await Promise.allSettled(
    targets.map(async (target) => {
      try {
        const lead = await auditTarget(target);
        completed++;
        emit({
          type: 'progress',
          completed,
          total: targets.length,
          domain: target.domain,
          score: lead.total_score,
          grade: lead.grade,
        });
        return lead;
      } catch (err) {
        completed++;
        emit({
          type: 'progress',
          completed,
          total: targets.length,
          domain: target.domain,
          error: err.message,
        });
        return createUnreachableResult(target, err.message);
      }
    })
  );

  const leads = results
    .map(r => (r.status === 'fulfilled' ? r.value : createUnreachableResult({ domain: 'unknown' }, r.reason?.message || 'Unknown error')))
    .sort((a, b) => a.total_score - b.total_score);

  // Store leads so the /api/view/* routes can serve them as shareable links
  for (const lead of leads) {
    if (lead.domain && lead.domain !== 'unknown') {
      // Add view links to each lead
      lead.report_url = `/api/view/report?domain=${encodeURIComponent(lead.domain)}`;
      lead.preview_url = `/api/view/preview?domain=${encodeURIComponent(lead.domain)}`;
      storeLead(lead.domain, lead);
    }
  }

  emit({ type: 'complete', leads });
  return leads;
}

async function auditTarget(target) {
  const resolved = await resolve(target.domain);

  if (resolved.status === 'down') {
    return createUnreachableResult(target, 'Site is unreachable');
  }

  if (resolved.status === 'parked') {
    return createParkedResult(target);
  }

  if (resolved.status === 'blocked') {
    return createBlockedResult(target);
  }

  const url = resolved.resolved_url;

  const [scraped, analyzed] = await Promise.all([
    scrape(url),
    analyze(url),
  ]);

  const scored = score(scraped, analyzed, target.domain);

  const report = generateReport(scored, target, scraped, analyzed);
  const email = await draftEmail(scored, target);

  return {
    ...report,
    email_subject: email.email_subject,
    email_body: email.email_body,
  };
}

function createUnreachableResult(target, reason = 'Site is unreachable') {
  return {
    domain: target.domain,
    business_name: target.business_name || target.domain,
    grade: 'F',
    total_score: 0,
    pillar_scores: { identity: 0, contact: 0, links: 0, design: 0 },
    pillar_findings: {
      identity: [{ pass: false, text: reason }],
      contact: [{ pass: false, text: reason }],
      links: [{ pass: false, text: reason }],
      design: [{ pass: false, text: reason }],
    },
    top_issues: [
      `Website is unreachable — ${reason}`,
      'Cannot evaluate any aspect of the site',
      'Domain may be valuable but the site needs to be online first',
    ],
    recommendations: [
      'Get the website back online — this is the most critical step',
      'Consider a modern website builder (Squarespace, WordPress, or custom)',
      'Ensure reliable hosting with 99.9% uptime',
    ],
    email_subject: `Your website at ${target.domain} — it's not loading`,
    email_body: `Hi,

I came across ${target.domain} and tried to check out the website, but it doesn't appear to be loading. A domain like ${target.domain} has real value — it's worth making sure there's a working site behind it.

If you're between web providers or the site is temporarily down, I'd be happy to help get it back up and looking great. A working website is the foundation of your online presence.

Feel free to reply or give me a call if you'd like to chat.

Best,
[YOUR NAME]
[YOUR COMPANY]
[YOUR EMAIL]
[YOUR PHONE]

---
*Drafted by an AI audit tool. Verify findings before sending.*`,
  };
}

function createParkedResult(target) {
  return {
    domain: target.domain,
    business_name: target.business_name || target.domain,
    grade: 'F',
    total_score: 0,
    pillar_scores: { identity: 0, contact: 0, links: 0, design: 0 },
    pillar_findings: {
      identity: [{ pass: false, text: 'Domain is parked — no business website' }],
      contact: [{ pass: false, text: 'Domain is parked — no contact information' }],
      links: [{ pass: false, text: 'Domain is parked — no navigation' }],
      design: [{ pass: false, text: 'Domain is parked — no design to evaluate' }],
    },
    top_issues: [
      'Domain is parked — no active website',
      'Potential customers searching for this domain find nothing',
      'The domain name itself has brand value that is being wasted',
    ],
    recommendations: [
      'Build a website — even a simple landing page is better than a parked domain',
      'If not using the domain, consider whether selling it makes sense',
      'At minimum, redirect it to an active web presence',
    ],
    email_subject: `Your domain ${target.domain} — it's not being used`,
    email_body: `Hi,

I came across ${target.domain} and noticed the domain is currently parked — there's no active website behind it.

A domain like ${target.domain} has real brand value. Anyone searching for it right now finds a placeholder page, which is a missed opportunity.

Whether you're planning to build a site or just haven't gotten around to it, I'd be happy to help get something up that puts the domain to work. Even a simple landing page with your contact info would be better than what's there now.

Feel free to reply or give me a call.

Best,
[YOUR NAME]
[YOUR COMPANY]
[YOUR EMAIL]
[YOUR PHONE]

---
*Drafted by an AI audit tool. Verify findings before sending.*`,
  };
}

function createBlockedResult(target) {
  return {
    domain: target.domain,
    business_name: target.business_name || target.domain,
    grade: 'C',
    total_score: 50,
    pillar_scores: { identity: 12, contact: 12, links: 12, design: 14 },
    pillar_findings: {
      identity: [{ pass: false, text: 'Site blocks automated access, so business identity could not be fully audited' }],
      contact: [{ pass: false, text: 'Contact details could not be reliably extracted because the site is protected' }],
      links: [{ pass: false, text: 'Navigation and page structure could not be fully inspected due to access restrictions' }],
      design: [{ pass: true, text: 'The website appears to be live, but protected by anti-bot measures' }],
    },
    top_issues: [
      'Website blocks automated audit access',
      'Key trust/contact/navigation details could not be fully inspected',
      'A browser-based/manual review is needed for a full audit',
    ],
    recommendations: [
      'Run a browser-rendered audit or manual review instead of a simple fetch-based audit',
      'Do not treat this site as down — it is likely protected by anti-bot tooling',
      'Capture rendered HTML/screenshots through Playwright for a fuller analysis',
    ],
    email_subject: `Quick note on ${target.domain}`,
    email_body: `Hi,

I came across ${target.domain} while reviewing sites in your space. The site appears to be live, but it blocks automated audit access, which usually means there are anti-bot protections in place.

That made a full automated review incomplete, but it also suggests the site is active and worth reviewing manually from a conversion and usability standpoint.

If helpful, I can still put together a browser-based/manual audit focused on layout, messaging, contact visibility, and conversion flow.

Best,
[YOUR NAME]
[YOUR COMPANY]
[YOUR EMAIL]
[YOUR PHONE]

---
*Drafted by an AI audit tool. Verify findings before sending.*`,
  };
}