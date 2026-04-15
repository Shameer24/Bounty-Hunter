/**
 * Skill 5 — Report Generator
 *
 * Structures all audit data into a JSON object for the frontend to render.
 * Resolves the best available business name from multiple sources.
 */

/**
 * @param {object} scored   Output from scorer.js
 * @param {object} target   { business_name, domain }
 * @param {object} scraped  Output from scraper.js
 * @param {object} analyzed Output from analyzer.js
 * @returns {object} Structured report data
 */
export function generateReport(scored, target, scraped, analyzed) {
  const domain = scored.domain || target.domain;
  const business_name = resolveName(domain, target, scraped);

  return {
    domain,
    business_name,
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

    // Contact info found on the site
    to_email: scraped?.contact_info?.emails_found?.[0] || '',

    // Raw audit data used to build the redesign preview
    scraped,
    analyzed,
  };
}

// ---------------------------------------------------------------------------
// Name resolution — priority chain with quality checks
// ---------------------------------------------------------------------------

/**
 * Resolve the best business name from all available sources.
 *
 * Priority:
 *  1. Scraped H1 text from the actual homepage (most authoritative)
 *  2. Logo alt text (often the official business name)
 *  3. Page <title> — first segment before separators
 *  4. Domain-derived name (plumber.com → "Plumber")
 *
 * The discoverer's initial name (target.business_name) is NOT trusted
 * because for premium domains it often picks up taglines from DNS/title
 * before we've scraped the real site.
 */
function resolveName(domain, target, scraped) {
  const content = scraped?.content || {};
  const meta = scraped?.meta || {};

  // 1. H1 or logo alt from the actual website
  const h1Name = content.business_name || '';
  if (isValidName(h1Name)) return h1Name;

  // 2. Page title — extract first meaningful segment
  const titleName = cleanTitle(meta.title || '');
  if (isValidName(titleName)) return titleName;

  // 3. Domain-derived name — always works, always relevant for premium domains
  return domainToName(domain);
}

/**
 * Extract a clean name from a page <title> tag.
 * "Pruzansky Plumbing & Heating | NJ" → "Pruzansky Plumbing & Heating"
 */
function cleanTitle(title) {
  if (!title) return '';

  // Try splitting on pipe, dash, em-dash, bullet separators
  const separators = /\s*[|–—·•]\s*/;
  const segments = title.split(separators);

  for (const seg of segments) {
    const trimmed = seg.trim();
    if (isValidName(trimmed)) return trimmed;
  }

  // Try dash split separately (dashes are also used in names like "A-1 Plumbing")
  const dashSegments = title.split(/\s+-\s+/);
  for (const seg of dashSegments) {
    const trimmed = seg.trim();
    if (isValidName(trimmed)) return trimmed;
  }

  return '';
}

/**
 * "pruzansky.com" → "Pruzansky"
 * "a1plumbingandheating.com" → "A1plumbingandheating"
 */
function domainToName(domain) {
  if (!domain) return 'Unknown';
  return domain
    .replace(/^www\./, '')
    .replace(/\.(com|net|org|co|io|us|biz|info)$/i, '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim() || domain;
}

/**
 * Check if a string is a valid business name (not a tagline, not garbage).
 */
function isValidName(str) {
  if (!str || str.length < 2 || str.length > 100) return false;
  const lower = str.toLowerCase().trim();

  // Reject generic page titles
  if (/^(home|welcome|page|index|untitled|loading|website|official|site|main)$/i.test(lower)) return false;

  // Reject tagline openers — these are descriptions, not names
  if (/^(over |best |top |find |get |the best |your |our |we |how |why |about |free |cheap |affordable |quality |trusted |reliable |professional |serving |since |established |for all |new |more than |call |contact |#1 |number one |discover |explore |buy |shop )/i.test(lower)) return false;

  // Reject pure numbers
  if (/^\d[\d\s,.]*$/.test(str)) return false;

  // Reject sentence-like strings
  if (/\b(near you|in your area|we offer|we provide|years of|services for|serving the|since \d{4}|click here|learn more)\b/i.test(lower)) return false;

  return true;
}
