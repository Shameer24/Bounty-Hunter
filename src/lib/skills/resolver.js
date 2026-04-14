/**
 * Skill 1 — Domain Resolver
 *
 * HEAD request with 5 s timeout. Classifies each domain as:
 *  live | redirect | parked | down
 */

const PARKED_INDICATORS = [
  'parked', 'for sale', 'buy this domain', 'domain for sale',
  'this domain is for sale', 'godaddy', 'hugedomains', 'sedo',
  'afternic', 'dan.com', 'undeveloped', 'bodis', 'above.com',
  'parkingcrew', 'domainlore',
];

/**
 * Resolve a single domain.
 * @param {string} domain  e.g. "chicagoproplumbing.com"
 * @returns {Promise<{domain, status, resolved_url, redirect}>}
 */
export async function resolve(domain) {
  const url = domain.startsWith('http') ? domain : `https://${domain}`;

  try {
    const res = await fetch(url, {
      method: 'GET',            // some servers reject HEAD
      redirect: 'follow',
      signal: AbortSignal.timeout(8_000),
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      },
    });

    const finalUrl = res.url || url;
    const redirected = finalUrl.replace(/\/+$/, '') !== url.replace(/\/+$/, '');

    // Quick parked-domain check on small pages
    let parked = false;
    try {
      const text = (await res.text()).toLowerCase();
      if (text.length < 20_000) {
        parked = PARKED_INDICATORS.some(p => text.includes(p));
      }
    } catch { /* body may have been consumed or timed out */ }

    if (parked) {
      return { domain, status: 'parked', resolved_url: finalUrl, redirect: redirected };
    }

    if (res.ok || (res.status >= 300 && res.status < 400)) {
      return {
        domain,
        status: redirected ? 'redirect' : 'live',
        resolved_url: finalUrl,
        redirect: redirected,
      };
    }

    return { domain, status: 'down', resolved_url: null, redirect: false };
  } catch (err) {
    // Try HTTP as fallback
    try {
      const httpUrl = `http://${domain}`;
      const res = await fetch(httpUrl, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(5_000),
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });
      if (res.ok) {
        return { domain, status: 'live', resolved_url: res.url || httpUrl, redirect: false };
      }
    } catch { /* also failed */ }

    return { domain, status: 'down', resolved_url: null, redirect: false };
  }
}
