/**
 * Skill 5 — Report Generator
 *
 * Structures all audit data into a JSON object for the frontend to render.
 * (The frontend handles all visual presentation.)
 */

/**
 * @param {object} scored  Output from scorer.js
 * @param {object} target  { business_name, domain }
 * @returns {object} Structured report data
 */
export function generateReport(scored, target, scraped) {
  return {
    domain: scored.domain || target.domain,
    business_name: target.business_name || scored.domain,
    grade: scored.grade,
    total_score: scored.total_score,
    pillar_scores: {
      identity: scored.scores.identity.score,
      contact: scored.scores.contact.score,
      links: scored.scores.links.score,
      design: scored.scores.design.score,
    },
    pillar_findings: {
      identity: scored.scores.identity.findings,
      contact: scored.scores.contact.findings,
      links: scored.scores.links.findings,
      design: scored.scores.design.findings,
    },
    top_issues: scored.top_issues,
    recommendations: scored.recommendations,
    // Contact email found on the site — used to pre-fill mailto: To field
    to_email: scraped?.contact_info?.emails_found?.[0] || '',
  };
}
