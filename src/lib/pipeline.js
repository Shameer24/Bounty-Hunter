/**
 * Pipeline Orchestrator
 *
 * Runs the full audit pipeline:
 *   Skill 0 → for each target: Skill 1 → [Skill 2 ∥ Skill 3] → Skill 4 → [Skill 5 ∥ Skill 6]
 *   → aggregate → sort by score ascending → return
 *
 * Uses a streaming callback to send progress events to the client.
 */

import { discover } from './skills/discoverer.js';
import { resolve } from './skills/resolver.js';
import { scrape } from './skills/scraper.js';
import { analyze } from './skills/analyzer.js';
import { score } from './skills/scorer.js';
import { generateReport } from './skills/reporter.js';
import { draftEmail } from './skills/drafter.js';

/**
 * Run the full pipeline.
 *
 * @param {string} query         User's search query
 * @param {(event: object) => void} emit  Callback to stream events
 * @returns {Promise<object[]>}  Array of lead objects sorted by score ascending
 */
export async function runPipeline(query, emit) {
  // ------------------------------------------------------------------
  // Step 0: Discover targets
  // ------------------------------------------------------------------
  emit({ type: 'status', message: 'Finding businesses...' });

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
    emit({ type: 'error', message: 'No viable targets found.' });
    return [];
  }

  // ------------------------------------------------------------------
  // Steps 1–6: Audit each target in parallel
  // ------------------------------------------------------------------
  emit({ type: 'status', message: `Auditing ${targets.length} sites...` });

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
        // Return a zero-score result for failed targets
        return createUnreachableResult(target, err.message);
      }
    })
  );

  // ------------------------------------------------------------------
  // Step 7: Aggregate and sort
  // ------------------------------------------------------------------
  const leads = results
    .map(r => (r.status === 'fulfilled' ? r.value : createUnreachableResult({ domain: 'unknown' }, r.reason?.message || 'Unknown error')))
    .sort((a, b) => a.total_score - b.total_score); // worst first

  emit({ type: 'complete', leads });
  return leads;
}

// ---------------------------------------------------------------------------
// Per-target audit pipeline
// ---------------------------------------------------------------------------

async function auditTarget(target) {
  // Skill 1: Resolve
  const resolved = await resolve(target.domain);

  if (resolved.status === 'down') {
    return createUnreachableResult(target, 'Site is unreachable');
  }

  if (resolved.status === 'parked') {
    return createParkedResult(target);
  }

  const url = resolved.resolved_url;

  // Skill 2 + 3: Parallel
  const [scraped, analyzed] = await Promise.all([
    scrape(url),
    analyze(url),
  ]);

  // Skill 4: Score
  const scored = score(scraped, analyzed, target.domain);

  // Skill 5 + 6: Parallel (both are synchronous/fast, but keep the pattern)
  const report = generateReport(scored, target, scraped);
  const email = draftEmail(scored, target);

  return {
    ...report,
    email_subject: email.email_subject,
    email_body: email.email_body,
  };
}

// ---------------------------------------------------------------------------
// Fallback results
// ---------------------------------------------------------------------------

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
    email_body: `Hi,\n\nI came across ${target.domain} and tried to check out the website, but it doesn't appear to be loading. A domain like ${target.domain} has real value — it's worth making sure there's a working site behind it.\n\nIf you're between web providers or the site is temporarily down, I'd be happy to help get it back up and looking great. A working website is the foundation of your online presence.\n\nFeel free to reply or give me a call if you'd like to chat.\n\nBest,\n[YOUR NAME]\n[YOUR COMPANY]\n[YOUR EMAIL]\n[YOUR PHONE]\n\n---\n*Drafted by an AI audit tool. Verify findings before sending.*`,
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
    email_body: `Hi,\n\nI came across ${target.domain} and noticed the domain is currently parked — there's no active website behind it.\n\nA domain like ${target.domain} has real brand value. Anyone searching for it right now finds a placeholder page, which is a missed opportunity.\n\nWhether you're planning to build a site or just haven't gotten around to it, I'd be happy to help get something up that puts the domain to work. Even a simple landing page with your contact info would be better than what's there now.\n\nFeel free to reply or give me a call.\n\nBest,\n[YOUR NAME]\n[YOUR COMPANY]\n[YOUR EMAIL]\n[YOUR PHONE]\n\n---\n*Drafted by an AI audit tool. Verify findings before sending.*`,
  };
}
