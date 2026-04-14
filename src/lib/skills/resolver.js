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
  const httpsUrl = domain.startsWith('http') ? domain : `https://${domain}`;
  const httpUrl = `http://${domain.replace(/^https?:\/\//, '')}`;

  // Try HTTPS first, then HTTP — be generous with what counts as 'live'
  for (const url of [httpsUrl, httpUrl]) {
    try {
      const res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(12_000),
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        },
      });

      const finalUrl = res.url || url;
      const redirected = finalUrl.replace(/\/+$/, '') !== url.replace(/\/+$/, '');

      // Parked check only on small pages and only on clear indicators
      let parked = false;
      let bodyText = '';
      try {
        bodyText = (await res.clone().text()).toLowerCase();
        if (bodyText.length < 15_000) {
          const strongParkedIndicators = ['for sale', 'buy this domain', 'domain for sale', 'this domain is for sale', 'parkingcrew', 'bodis.com', 'sedoparking'];
          parked = strongParkedIndicators.some(p => bodyText.includes(p));
        }
      } catch { /* ignore */ }

      if (parked) {
        return { domain, status: 'parked', resolved_url: finalUrl, redirect: redirected, body_preview: bodyText.slice(0, 500) };
      }

      // Accept anything that loaded — even 4xx/5xx pages exist and can be audited
      if (res.status < 500 || bodyText.length > 500) {
        return {
          domain,
          status: redirected ? 'redirect' : 'live',
          resolved_url: finalUrl,
          redirect: redirected,
          ssl: url.startsWith('https'),
        };
      }
    } catch (err) {
      // SSL errors, cert issues etc — try next URL
      continue;
    }
  }

  return { domain, status: 'down', resolved_url: null, redirect: false };
}
