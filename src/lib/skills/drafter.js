/**
 * Skill 6 — Email Drafter
 *
 * Generates a personalized cold outreach email based on audit findings.
 * Tailored for premium domain outreach — the hook is the domain's value
 * vs. the website's current state.
 *
 * Rules:
 *  - 150–250 words
 *  - Hook (domain value) → 2–3 specific findings → offer report → CTA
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

  const hook = buildHook(domain, name, totalScore);
  const findingsText = buildFindings(scored, topIssues);

  const scoreContext = totalScore <= 40
    ? `That puts it in the "${grade}" range, which means there's significant room for improvement.`
    : totalScore <= 60
    ? `A few targeted changes could move this into solid territory.`
    : `The fundamentals are there — a few fixes would make a real difference.`;

  const subject = `${domain} — quick website audit`;

  const body = `Hi,

${hook}

${findingsText}

Overall, the site scored ${totalScore}/100 across the basics — mobile experience, contact accessibility, trust signals, and navigation. ${scoreContext}

I put together two things for you:

📄 Full Audit Report — the specific findings and scores:
[YOUR_SITE_URL]/api/view/report?domain=${encodeURIComponent(domain)}

✨ Redesign Preview — what the site could look like with these issues addressed:
[YOUR_SITE_URL]/api/view/preview?domain=${encodeURIComponent(domain)}

If any of this is useful or you'd like to talk through it, just reply to this email${target.phone ? ' or give me a call' : ''}.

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

function buildHook(domain, name, totalScore) {
  // Detect if it's a premium short domain
  const parts = domain.split('.');
  const word = parts[0].replace(/^www$/, parts[1] || '');
  const isShort = word.length <= 12;
  const isDotCom = domain.endsWith('.com');

  if (totalScore === 0) {
    return `I came across ${domain} and noticed the website isn't loading. A domain like ${domain}${isShort && isDotCom ? ' — a short .com' : ''} has real value, and it's worth making sure there's a working site behind it.`;
  }

  if (isShort && isDotCom) {
    return `I came across ${domain} — a strong, memorable domain name. I ran a quick audit on the website behind it and found some things that might be holding it back from matching the domain's potential.`;
  }

  return `I came across ${domain} and ran a quick audit on the website. I noticed a few things that could be costing you visitors and wanted to share what I found.`;
}

function buildFindings(scored, topIssues) {
  const findings = [];

  for (let i = 0; i < Math.min(3, topIssues.length); i++) {
    findings.push(topIssues[i]);
  }

  // If not enough top issues, pull from pillar findings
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

  return 'Here\'s what stood out:\n\n' + findings.map((f, i) => `${i + 1}. ${f}`).join('\n\n');
}
