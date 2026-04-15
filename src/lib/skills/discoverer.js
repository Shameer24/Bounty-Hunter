/**
 * Skill 0 — Premium Domain Discoverer
 *
 * Takes a keyword like "plumber" and generates premium single-word domain
 * variations (plumber.com, plumbing.com, theplumber.com, etc.).
 * Then checks which ones are live — those are audit targets.
 *
 * The thesis: a short .com domain has real value, but many sit behind
 * outdated or broken websites. Those are leads.
 */

// ---------------------------------------------------------------------------
// Domain generation
// ---------------------------------------------------------------------------

const TLDS = ['.com', '.net', '.org', '.co', '.us'];

/**
 * Generate domain candidates from a keyword.
 * e.g. "plumber" → plumber.com, plumbing.com, plumbers.com, theplumber.com, etc.
 */
function generateDomainCandidates(keyword) {
  const word = keyword.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!word) return [];

  const variations = new Set();

  // Exact word across TLDs
  for (const tld of TLDS) {
    variations.add(word + tld);
  }

  // Common morphological variations (.com only for these)
  const suffixes = ['s', 'ing', 'er', 'ers', 'ly', 'pro', 'hub', 'zone', 'now', 'go', 'my'];
  const prefixes = ['the', 'my', 'get', 'go', 'pro', 'best', 'top', 'all'];

  for (const s of suffixes) {
    if (!word.endsWith(s)) {
      variations.add(word + s + '.com');
    }
  }

  for (const p of prefixes) {
    variations.add(p + word + '.com');
  }

  // Handle special plurals/verb forms
  if (word.endsWith('er')) {
    variations.add(word.slice(0, -2) + 'ing.com'); // plumber → plumbing
    variations.add(word + 's.com');                  // plumber → plumbers
  }
  if (word.endsWith('ing')) {
    variations.add(word.slice(0, -3) + 'er.com');   // plumbing → plumber
    variations.add(word.slice(0, -3) + 'ers.com');  // plumbing → plumbers
  }
  if (word.endsWith('ist')) {
    variations.add(word + 's.com');                  // dentist → dentists
  }

  return [...variations];
}

// ---------------------------------------------------------------------------
// DNS / live check
// ---------------------------------------------------------------------------

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

/**
 * Check if a domain has a live website (not just DNS — an actual HTTP response).
 * Returns null if down, or { domain, url, title } if live.
 */
async function checkDomain(domain) {
  const urls = [`https://${domain}`, `http://${domain}`];

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(8_000),
        headers: { 'User-Agent': UA },
      });

      if (res.status >= 500) continue;

      // Read enough body to extract a title
      const html = await res.text();
      if (!html || html.length < 100) continue;

      // Extract title for business name
      const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
      const rawTitle = titleMatch ? titleMatch[1].trim() : '';

      return {
        domain,
        url: res.url || url,
        title: rawTitle,
        bodyLength: html.length,
      };
    } catch {
      continue;
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// Name extraction
// ---------------------------------------------------------------------------

/**
 * Derive a business name from the domain's page title or domain itself.
 * For premium domains, the domain name IS often the brand.
 */
function extractName(title, domain) {
  const domainName = domain
    .replace(/^www\./, '')
    .replace(/\.(com|net|org|co|io|us|biz|info)$/i, '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim();

  if (!title || title.length < 3) return domainName;

  // Split title on common separators, try each segment
  const segments = title.split(/\s*[|–—·•]\s*/);
  for (const seg of segments) {
    const cleaned = seg.trim();
    if (cleaned.length >= 3 && cleaned.length < 80 && isLikelyName(cleaned)) {
      return cleaned;
    }
  }

  // Try splitting on dashes
  const dashSegments = title.split(/\s*-\s*/);
  for (const seg of dashSegments) {
    const cleaned = seg.trim();
    if (cleaned.length >= 3 && cleaned.length < 80 && isLikelyName(cleaned)) {
      return cleaned;
    }
  }

  return domainName;
}

/**
 * Reject taglines and phrases that aren't real business names.
 */
function isLikelyName(str) {
  const lower = str.toLowerCase();
  // Reject generic page titles
  if (/^(home|welcome|page|index|untitled|loading|website|official site)$/i.test(lower)) return false;
  // Reject tagline-style openers
  if (/^(over|best|top|find|get|the best|your |our |we |how |why |about |free |cheap |affordable |quality |trusted |reliable |professional |serving |since |established |for all |new |more than|call |contact |#1 )/i.test(lower)) return false;
  // Reject pure numbers
  if (/^\d[\d\s]*$/.test(str)) return false;
  // Reject sentence-like phrases
  if (/\b(near you|in your|we offer|we provide|years of|services for|serving the|since \d{4})\b/i.test(lower)) return false;
  return true;
}

// ---------------------------------------------------------------------------
// Main discover function
// ---------------------------------------------------------------------------

export async function discover(query) {
  const keyword = query.trim().toLowerCase();

  if (!keyword) {
    throw new Error('Please enter a keyword like "plumber", "lawyer", or "dentist".');
  }

  // If user entered a full domain (has a dot), treat it as a direct target
  if (keyword.includes('.')) {
    const domain = keyword.replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
    const result = await checkDomain(domain);
    if (!result) {
      throw new Error(`${domain} does not appear to have a live website.`);
    }
    return {
      query: keyword,
      targets: [{
        business_name: extractName(result.title, domain),
        domain,
        url: result.url,
      }],
      total_found: 1,
    };
  }

  // Generate premium domain candidates
  const candidates = generateDomainCandidates(keyword);

  if (candidates.length === 0) {
    throw new Error('Could not generate domain candidates from that keyword. Try a single word like "plumber" or "lawyer".');
  }

  // Check which domains are live (parallel, with concurrency limit)
  const BATCH_SIZE = 8;
  const liveResults = [];

  for (let i = 0; i < candidates.length && liveResults.length < 10; i += BATCH_SIZE) {
    const batch = candidates.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(batch.map(d => checkDomain(d)));

    for (const r of results) {
      if (r.status === 'fulfilled' && r.value) {
        liveResults.push(r.value);
      }
    }
  }

  if (liveResults.length === 0) {
    throw new Error(`No live websites found for "${keyword}" domain variations. Try a different keyword.`);
  }

  // Build targets — use domain-derived names, the reporter will improve them after scraping
  const targets = liveResults.map(r => ({
    business_name: extractName(r.title, r.domain),
    domain: r.domain,
    url: r.url,
  }));

  return {
    query: keyword,
    targets,
    total_found: targets.length,
  };
}
