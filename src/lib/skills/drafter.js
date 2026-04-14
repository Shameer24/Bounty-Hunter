/**
 * Skill 6 — Email Drafter
 *
 * Generates a personalized cold outreach email based on audit findings.
 * Returns subject + body as strings for the frontend.
 *
 * Rules:
 *  - 150–250 words
 *  - Hook → 2–3 specific findings → offer report → CTA
 *  - Professional, direct, helpful. No hype.
 *  - Placeholders: [YOUR NAME], [YOUR COMPANY], [YOUR EMAIL], [YOUR PHONE]
 */

/**
 * @param {object} scored  Output from scorer.js
 * @param {object} target  { business_name, domain }
 * @returns {{ email_subject: string, email_body: string }}
 */
export function draftEmail(scored, target) {
  const domain = scored.domain || target.domain;
  const name = target.business_name || domain;
  const grade = scored.grade;
  const totalScore = scored.total_score;
  const topIssues = scored.top_issues || [];
  const recommendations = scored.recommendations || [];

  // Build the hook
  const hook = buildHook(domain, name, totalScore, topIssues);

  // Build the findings section (2-3 specific issues)
  const findingsText = buildFindings(scored, topIssues);

  // Build the full email
  const subject = `Your website at ${domain} — quick audit findings`;

  const body = `Hi,

${hook}

${findingsText}

Overall, the site scored ${totalScore}/100 across the basics — mobile experience, contact accessibility, trust signals, and navigation. ${totalScore <= 40 ? `That puts it in the "${grade}" range, which means there's significant room for improvement.` : totalScore <= 60 ? `A few targeted changes could move this into solid territory.` : `The fundamentals are there — a few fixes would make a real difference.`}

I've put together a full visual audit report with specific recommendations. Happy to share it if you're interested — just reply to this email or give me a call.

Best,
[YOUR NAME]
[YOUR COMPANY]
[YOUR EMAIL]
[YOUR PHONE]

---
*Drafted by an AI audit tool. All findings are based on automated analysis and should be verified.*`;

  return { email_subject: subject, email_body: body };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildHook(domain, name, totalScore, topIssues) {
  const domainParts = domain.split('.');
  const isShortDomain = domainParts[0].length <= 10 && domainParts.length === 2;

  if (totalScore === 0) {
    return `I came across ${domain} and noticed the website isn't loading. A domain like ${domain} has real value — it's worth making sure there's a working site behind it.`;
  }

  if (isShortDomain) {
    return `I came across ${domain} and was struck by what a strong domain name it is${domain.endsWith('.com') ? ' — a short .com in your industry is rare and valuable' : ''}. Out of curiosity, I ran a quick audit on the site and wanted to share what I found.`;
  }

  return `I came across ${name}'s website at ${domain} and ran a quick audit. I noticed a few things that might be costing you leads, and wanted to share what I found.`;
}

function buildFindings(scored, topIssues) {
  const findings = [];

  // Use top issues, but make them concrete
  for (let i = 0; i < Math.min(3, topIssues.length); i++) {
    findings.push(topIssues[i]);
  }

  // If we don't have enough top issues, pull from pillar findings
  if (findings.length < 2) {
    for (const pillar of ['design', 'contact', 'identity', 'links']) {
      const pillarFindings = scored.scores[pillar]?.findings || [];
      for (const f of pillarFindings) {
        if (!f.pass && findings.length < 3) {
          findings.push(f.text);
        }
      }
    }
  }

  if (findings.length === 0) {
    return 'The site is doing well on the basics, but there are a few areas where small improvements could make a noticeable difference.';
  }

  return findings.map((f, i) => `${i + 1}. ${f}`).join('\n\n');
}
