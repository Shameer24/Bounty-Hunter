/**
 * Skill 0 — Business Discoverer
 *
 * Takes a natural-language query like "plumbers in Chicago" and returns
 * 5–10 independent local businesses with live websites.
 *
 * Strategy:
 *  1. If SERP_API_KEY is set → use SerpAPI (most reliable)
 *  2. Fallback → scrape DuckDuckGo HTML results
 */

import * as cheerio from 'cheerio';

// ---------------------------------------------------------------------------
// Domains to skip (directories, social platforms, franchises)
// ---------------------------------------------------------------------------

const SKIP_DOMAINS = new Set([
  'yelp.com', 'yellowpages.com', 'google.com', 'angi.com', 'houzz.com',
  'thumbtack.com', 'bbb.org', 'facebook.com', 'instagram.com', 'twitter.com',
  'linkedin.com', 'youtube.com', 'homeadvisor.com', 'angieslist.com',
  'mapquest.com', 'manta.com', 'superpages.com', 'whitepages.com',
  'porch.com', 'nextdoor.com', 'tripadvisor.com', 'amazon.com', 'apple.com',
  'wikipedia.org', 'reddit.com', 'pinterest.com', 'tiktok.com', 'x.com',
  'bark.com', 'expertise.com', 'chamberofcommerce.com', 'foursquare.com',
  'citysearch.com', 'merchantcircle.com', 'kudzu.com', 'dexknows.com',
  'hotfrog.com', 'brownbook.net', 'cylex.us.com', 'storeboard.com',
  'alignable.com', 'glassdoor.com', 'indeed.com', 'craigslist.org',
]);

const CHAIN_KEYWORDS = [
  'homedepot', 'lowes', 'roto-rooter', 'mr-rooter', 'servicemaster',
  'stanley-steemer', 'molly-maid', 'merry-maids', 'servpro', 'coit',
  'aaaplumbing', 'benjaminfranklinplumbing', 'onehourheatandair',
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function domainFromUrl(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return null;
  }
}

function shouldSkip(domain) {
  if (!domain) return true;
  for (const skip of SKIP_DOMAINS) {
    if (domain === skip || domain.endsWith('.' + skip)) return true;
  }
  if (domain.endsWith('.gov') || domain.endsWith('.edu')) return true;
  const flat = domain.replace(/[^a-z]/g, '');
  for (const chain of CHAIN_KEYWORDS) {
    if (flat.includes(chain)) return true;
  }
  return false;
}

function extractBusinessName(title, domain) {
  if (!title) {
    return domain
      .replace(/\.(com|net|org|co|io)$/i, '')
      .replace(/[-_]/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
  }
  // Take the first segment before common separators
  let name = title.split(/\s*[|–—·•]\s*/)[0].trim();
  if (name.length < 2 || name.length > 80) {
    name = title.split(/\s*-\s*/)[0].trim();
  }
  return name || domain;
}

// ---------------------------------------------------------------------------
// SerpAPI search (primary, if key is present)
// ---------------------------------------------------------------------------

async function searchSerpAPI(query) {
  const key = process.env.SERP_API_KEY;
  if (!key) return null;

  const params = new URLSearchParams({
    q: `${query} website`,
    api_key: key,
    engine: 'google',
    num: 20,
  });

  const res = await fetch(`https://serpapi.com/search.json?${params}`, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) return null;

  const data = await res.json();
  const organic = data.organic_results || [];

  return organic.map(r => ({
    title: r.title || '',
    url: r.link || '',
    domain: domainFromUrl(r.link),
    snippet: r.snippet || '',
  }));
}

// ---------------------------------------------------------------------------
// DuckDuckGo HTML scraping (fallback)
// ---------------------------------------------------------------------------

async function searchDDG(query) {
  const body = `q=${encodeURIComponent(query + ' website')}&kl=us-en`;
  const res = await fetch('https://html.duckduckgo.com/html/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': UA,
    },
    body,
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) throw new Error(`DuckDuckGo returned ${res.status}`);

  const html = await res.text();
  const $ = cheerio.load(html);
  const results = [];

  $('.result__body').each((_i, el) => {
    const linkEl = $(el).find('.result__a');
    const snippetEl = $(el).find('.result__snippet');
    let href = linkEl.attr('href') || '';
    const title = linkEl.text().trim();
    const snippet = snippetEl.text().trim();

    // DDG wraps URLs via redirect
    if (href.includes('uddg=')) {
      try {
        const u = new URL(href, 'https://duckduckgo.com');
        href = decodeURIComponent(u.searchParams.get('uddg') || '');
      } catch {
        return;
      }
    }

    const domain = domainFromUrl(href);
    if (domain) results.push({ title, url: href, domain, snippet });
  });

  return results;
}

// ---------------------------------------------------------------------------
// Google search scraping (second fallback)
// ---------------------------------------------------------------------------

async function searchGoogle(query) {
  const q = encodeURIComponent(`${query} website`);
  const res = await fetch(`https://www.google.com/search?q=${q}&num=20&hl=en`, {
    headers: { 'User-Agent': UA },
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) throw new Error(`Google returned ${res.status}`);

  const html = await res.text();
  const $ = cheerio.load(html);
  const results = [];

  $('a[href^="/url?"]').each((_i, el) => {
    const href = $(el).attr('href') || '';
    const params = new URLSearchParams(href.replace('/url?', ''));
    const url = params.get('q') || '';
    const title = $(el).text().trim();
    const domain = domainFromUrl(url);
    if (domain) results.push({ title, url, domain, snippet: '' });
  });

  // Alternative selector
  if (results.length === 0) {
    $('a').each((_i, el) => {
      const href = $(el).attr('href') || '';
      if (!href.startsWith('http')) return;
      if (href.includes('google.com')) return;
      const domain = domainFromUrl(href);
      const title = $(el).text().trim();
      if (domain && title.length > 3) {
        results.push({ title, url: href, domain, snippet: '' });
      }
    });
  }

  return results;
}

// ---------------------------------------------------------------------------
// Main discover function
// ---------------------------------------------------------------------------

export async function discover(query) {
  let rawResults = null;

  // Try SerpAPI first
  try {
    rawResults = await searchSerpAPI(query);
  } catch (e) {
    console.warn('[discoverer] SerpAPI failed:', e.message);
  }

  // Try DuckDuckGo
  if (!rawResults || rawResults.length === 0) {
    try {
      rawResults = await searchDDG(query);
    } catch (e) {
      console.warn('[discoverer] DDG failed:', e.message);
    }
  }

  // Try Google
  if (!rawResults || rawResults.length === 0) {
    try {
      rawResults = await searchGoogle(query);
    } catch (e) {
      console.warn('[discoverer] Google failed:', e.message);
    }
  }

  if (!rawResults || rawResults.length === 0) {
    throw new Error('No search results found. Try a more specific query or enter domains directly.');
  }

  // Filter and deduplicate
  const seen = new Set();
  const targets = [];

  for (const r of rawResults) {
    if (shouldSkip(r.domain)) continue;
    if (seen.has(r.domain)) continue;
    seen.add(r.domain);

    targets.push({
      business_name: extractBusinessName(r.title, r.domain),
      domain: r.domain,
      url: r.url,
    });

    if (targets.length >= 10) break;
  }

  if (targets.length === 0) {
    throw new Error('Found search results but no independent business websites. Try a different query.');
  }

  return {
    query,
    targets,
    total_found: targets.length,
  };
}
