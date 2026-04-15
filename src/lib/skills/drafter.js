/**
 * Skill 6 — Email Drafter
 *
 * Generates a personalized cold outreach email based on audit findings.
 *
 * Primary path:  Claude Haiku — reads the actual audit data and writes a
 *                genuinely personalized email. Chosen because the task is
 *                bounded and structured: we have all the data, we just need
 *                fluent prose. Haiku is fast and cheap for this.
 *
 * Fallback path: Template-based draft — used when ANTHROPIC_API_KEY is not
 *                set or if the API call fails.
 *
 * Rules (both paths):
 *  - 150–250 words
 *  - Hook → 2–3 specific findings → offer report → soft CTA
 *  - Professional, direct, no hype
 *  - Placeholders: [YOUR NAME], [YOUR COMPANY], [YOUR EMAIL], [YOUR PHONE]
 */

import Anthropic from '@anthropic-ai/sdk';

let _client = null;

function getClient() {
  if (!_client && process.env.ANTHROPIC_API_KEY) {
    _client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return _client;
}

/**
 * @param {object} scored  Output from scorer.js
 * @param {object} target  { business_name, domain }
 * @returns {Promise<{ email_subject: string, email_body: string }>}
 */
export async function draftEmail(scored, target) {
  const client = getClient();

  if (client) {
    try {
      return await draftWithClaude(client, scored, target);
    } catch (err) {
      console.warn('[drafter] Claude draft failed, using template:', err.message);
    }
  }

  return draftFromTemplate(scored, target);
}

// ---------------------------------------------------------------------------
// Primary path — Claude Haiku
// ---------------------------------------------------------------------------

async function draftWithClaude(client, scored, target) {
  const domain = scored.domain || target.domain;
  const name = target.business_name || domain;
  const grade = scored.grade;
  const totalScore = scored.total_score;
  const topIssues = scored.top_issues || [];

  const domainWord = domain.split('.')[0];
  const isPremiumDotCom = domain.endsWith('.com') && domainWord.length <= 12;

  const prompt = `You are drafting a cold outreach email for a web consultant who audits underperforming websites.

Domain audited: ${domain}${isPremiumDotCom ? ' (short, premium .com — worth acknowledging)' : ''}
Business name: ${name}
Audit score: ${totalScore}/100 — grade ${grade}

Top issues found on the site:
${topIssues.slice(0, 3).map((issue, i) => `${i + 1}. ${issue}`).join('\n')}

Write the email body (NOT the subject line). Follow these rules exactly:
- 150–200 words total
- Open with a specific, grounded observation about this domain or site — not generic
- Weave 2–3 of the findings naturally into prose — no numbered lists, no bullet points
- Mention there is a full audit report and a redesign preview available to share
- End with a soft CTA: reply to this email or give me a call — no pressure
- Tone: professional, direct, helpful — no exclamation marks, no hype
- Close with these exact placeholder lines (preserve formatting):

Best,
[YOUR NAME]
[YOUR COMPANY]
[YOUR EMAIL]
[YOUR PHONE]

---
*Drafted with AI assistance. Verify findings before sending.*

Return only the email body. No subject line. No preamble.`;

  const response = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 500,
    messages: [{ role: 'user', content: prompt }],
  });

  const body = response.content[0]?.text?.trim();
  if (!body) throw new Error('Empty response from Claude');

  return {
    email_subject: `${domain} — quick website audit`,
    email_body: body,
  };
}

// ---------------------------------------------------------------------------
// Fallback path — template-based draft
// ---------------------------------------------------------------------------

function draftFromTemplate(scored, target) {
  const domain = scored.domain || target.domain;
  const name = target.business_name || domain;
  const grade = scored.grade;
  const totalScore = scored.total_score;
  const topIssues = scored.top_issues || [];

  const hook = buildHook(domain, name, totalScore);
  const findingsText = buildFindings(scored, topIssues);

  const scoreContext = totalScore <= 40
    ? `That puts it in the "${grade}" range — there's significant room for improvement.`
    : totalScore <= 60
    ? `A few targeted changes could move this into solid territory.`
    : `The fundamentals are there — a few fixes would make a real difference.`;

  const body = `Hi,

${hook}

${findingsText}

Overall, the site scored ${totalScore}/100 across the basics — mobile experience, contact accessibility, trust signals, and navigation. ${scoreContext}

I have a full audit report and a redesign preview ready to share — showing exactly what's holding the site back and what a fix could look like.

If any of this is useful or you'd like to talk through it, just reply to this email${target.phone ? ' or give me a call' : ''}.

Best,
[YOUR NAME]
[YOUR COMPANY]
[YOUR EMAIL]
[YOUR PHONE]

---
*Drafted with AI assistance. Verify findings before sending.*`;

  return {
    email_subject: `${domain} — quick website audit`,
    email_body: body,
  };
}

function buildHook(domain, name, totalScore) {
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
