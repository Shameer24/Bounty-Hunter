/**
 * Skill — Screenshot Utility
 *
 * Takes a desktop screenshot of a URL using Playwright and returns
 * a base64-encoded JPEG string for use with vision models.
 *
 * Used by analyzer.js when ANTHROPIC_API_KEY is set.
 * Throws on failure so the caller can fall back to heuristics.
 */

import { chromium } from 'playwright';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

/**
 * @param {string} url         Resolved URL to screenshot
 * @param {object} options
 * @param {number} options.width    Viewport width (default 1280)
 * @param {number} options.height   Viewport height (default 800)
 * @param {number} options.timeout  Navigation timeout ms (default 20000)
 * @returns {Promise<string>} Base64-encoded JPEG
 */
export async function takeScreenshot(url, options = {}) {
  const { width = 1280, height = 800, timeout = 20_000 } = options;

  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const context = await browser.newContext({
      viewport: { width, height },
      userAgent: UA,
      locale: 'en-US',
    });

    const page = await context.newPage();

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout });

    // Let JS-rendered content settle
    await page.waitForTimeout(1500);

    const buffer = await page.screenshot({ type: 'jpeg', quality: 80 });
    return buffer.toString('base64');
  } finally {
    try {
      if (browser) await browser.close();
    } catch {}
  }
}
