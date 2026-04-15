import { chromium } from 'playwright';

const DEFAULT_TIMEOUT = 15000;

export async function fetchWithBrowser(url, options = {}) {
  const timeout = options.timeout || DEFAULT_TIMEOUT;

  let browser;
  let page;

  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const context = await browser.newContext({
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      viewport: { width: 1440, height: 900 },
      locale: 'en-US',
    });

    page = await context.newPage();

    const response = await page.goto(url, {
      waitUntil: 'domcontentloaded',
      timeout,
    });

    // Give client-rendered pages a moment to settle
    await page.waitForTimeout(1200);

    const html = await page.content();
    const finalUrl = page.url();

    return {
      ok: !!response,
      status: response?.status?.() ?? 200,
      url: finalUrl,
      html,
      blocked: looksBlocked(html),
      used_browser: true,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      url,
      html: null,
      blocked: false,
      error: err.message,
      used_browser: true,
    };
  } finally {
    try {
      if (page) await page.close();
    } catch {}
    try {
      if (browser) await browser.close();
    } catch {}
  }
}

function looksBlocked(html = '') {
  const text = html.toLowerCase();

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