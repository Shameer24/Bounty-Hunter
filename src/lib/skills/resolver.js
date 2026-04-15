/**
 * Skill 1 — Domain Resolver
 *
 * GET request with browser fallback. Classifies each domain as:
 *  live | redirect | parked | blocked | down
 */

import { fetchWithBrowser } from './browserFetch.js';

/**
 * Resolve a single domain.
 * @param {string} domain
 * @returns {Promise<{domain, status, resolved_url, redirect}>}
 */
export async function resolve(domain) {
  const httpsUrl = domain.startsWith('http') ? domain : `https://${domain}`;
  const httpUrl = `http://${domain.replace(/^https?:\/\//, '')}`;

  for (const url of [httpsUrl, httpUrl]) {
    // ------------------------------------------------------------------
    // First attempt: plain fetch
    // ------------------------------------------------------------------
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
      let bodyText = '';

      try {
        bodyText = (await res.clone().text()).toLowerCase();
      } catch {}

      const parked =
        bodyText.length < 15000 &&
        [
          'for sale',
          'buy this domain',
          'domain for sale',
          'this domain is for sale',
          'parkingcrew',
          'bodis.com',
          'sedoparking',
        ].some((p) => bodyText.includes(p));

      if (parked) {
        return {
          domain,
          status: 'parked',
          resolved_url: finalUrl,
          redirect: redirected,
          body_preview: bodyText.slice(0, 500),
        };
      }

      // If it loaded, even with 4xx but real HTML, accept it
      if (res.status < 500 || bodyText.length > 500) {
        // Special-case protected/blocked pages
        if (res.status === 401 || res.status === 403) {
          const blockedLike = looksBlocked(bodyText);
          if (blockedLike) {
            return {
              domain,
              status: 'blocked',
              resolved_url: finalUrl,
              redirect: redirected,
              ssl: url.startsWith('https'),
            };
          }
        }

        return {
          domain,
          status: redirected ? 'redirect' : 'live',
          resolved_url: finalUrl,
          redirect: redirected,
          ssl: url.startsWith('https'),
        };
      }
    } catch {
      // continue to browser fallback
    }

    // ------------------------------------------------------------------
    // Second attempt: browser fallback
    // ------------------------------------------------------------------
    const browserResult = await fetchWithBrowser(url, { timeout: 15_000 });

    if (browserResult.ok && browserResult.html) {
      const finalUrl = browserResult.url || url;
      const redirected = finalUrl.replace(/\/+$/, '') !== url.replace(/\/+$/, '');
      const bodyText = browserResult.html.toLowerCase();

      const parked =
        bodyText.length < 15000 &&
        [
          'for sale',
          'buy this domain',
          'domain for sale',
          'this domain is for sale',
          'parkingcrew',
          'bodis.com',
          'sedoparking',
        ].some((p) => bodyText.includes(p));

      if (parked) {
        return {
          domain,
          status: 'parked',
          resolved_url: finalUrl,
          redirect: redirected,
          body_preview: bodyText.slice(0, 500),
          used_browser: true,
        };
      }

      if (browserResult.blocked) {
        return {
          domain,
          status: 'blocked',
          resolved_url: finalUrl,
          redirect: redirected,
          ssl: url.startsWith('https'),
          used_browser: true,
        };
      }

      return {
        domain,
        status: redirected ? 'redirect' : 'live',
        resolved_url: finalUrl,
        redirect: redirected,
        ssl: url.startsWith('https'),
        used_browser: true,
      };
    }
  }

  return { domain, status: 'down', resolved_url: null, redirect: false };
}

function looksBlocked(text = '') {
  return [
    'access denied',
    'forbidden',
    'attention required',
    'verify you are human',
    'cf-challenge',
    'cloudflare',
    'captcha',
    'bot verification',
    'request blocked',
    'temporarily blocked',
    'akamai',
    'imperva',
  ].some((x) => text.includes(x));
}