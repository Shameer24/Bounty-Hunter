/**
 * Skill 2 — Site Scraper
 *
 * Fetches homepage + common sub-pages, extracts structured data for scoring.
 */

import * as cheerio from 'cheerio';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const TIMEOUT = 12_000;

// Sub-pages to attempt
const SUB_PAGES = ['/about', '/about-us', '/contact', '/contact-us', '/team', '/services'];

// Social domains we look for
const SOCIAL_PLATFORMS = ['facebook.com', 'twitter.com', 'x.com', 'instagram.com', 'linkedin.com', 'youtube.com', 'tiktok.com'];

// Phone regex (US-centric)
const PHONE_RE = /(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}/g;

// Email regex
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

// Address-ish patterns
const ADDRESS_RE = /\d{1,5}\s+[\w\s]+(?:St|Street|Ave|Avenue|Blvd|Boulevard|Dr|Drive|Rd|Road|Ln|Lane|Way|Ct|Court|Pl|Place|Pkwy|Parkway)\.?(?:[,\s]+[\w\s]+)?(?:[,\s]+[A-Z]{2})?(?:\s+\d{5})?/gi;

// ---------------------------------------------------------------------------
// Fetcher helper
// ---------------------------------------------------------------------------

async function fetchPage(url) {
  try {
    const start = Date.now();
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT),
      headers: { 'User-Agent': UA },
    });
    const loadTime = Date.now() - start;
    if (!res.ok) return { html: null, status: res.status, loadTime };
    const html = await res.text();
    return { html, status: res.status, loadTime };
  } catch {
    return { html: null, status: 0, loadTime: 0 };
  }
}

// ---------------------------------------------------------------------------
// Main scraper
// ---------------------------------------------------------------------------

export async function scrape(resolvedUrl) {
  const base = resolvedUrl.replace(/\/+$/, '');
  const isHttps = base.startsWith('https://');

  // Fetch homepage
  const homepage = await fetchPage(base);
  if (!homepage.html) {
    return emptyResult(resolvedUrl, isHttps, homepage.loadTime);
  }

  const $ = cheerio.load(homepage.html);

  // --- Meta ---
  const title = $('title').text().trim();
  const description = $('meta[name="description"]').attr('content') || '';
  const viewportTag = !!$('meta[name="viewport"]').length;
  const favicon = !!($('link[rel="icon"]').length || $('link[rel="shortcut icon"]').length);

  // --- Links ---
  const allLinks = [];
  $('a[href]').each((_i, el) => {
    const href = $(el).attr('href');
    if (href) allLinks.push(href);
  });

  const navLinks = [];
  $('nav a[href], header a[href], [role="navigation"] a[href]').each((_i, el) => {
    const href = $(el).attr('href');
    if (href && !href.startsWith('#') && !href.startsWith('javascript')) navLinks.push(href);
  });

  // Social links
  const socialLinks = [];
  for (const link of allLinks) {
    for (const platform of SOCIAL_PLATFORMS) {
      if (link.includes(platform)) {
        socialLinks.push(link);
        break;
      }
    }
  }

  // Footer links
  const footerLinks = [];
  $('footer a[href]').each((_i, el) => {
    const href = $(el).attr('href');
    const text = $(el).text().trim().toLowerCase();
    if (href && (text.includes('privacy') || text.includes('terms') || text.includes('sitemap') || text.includes('legal'))) {
      footerLinks.push({ href, text });
    }
  });

  // --- Contact info from homepage ---
  const bodyText = $('body').text();
  const emailsFound = [...new Set((bodyText.match(EMAIL_RE) || []))].slice(0, 5);
  const phonesFound = [...new Set((bodyText.match(PHONE_RE) || []))].filter(p => p.replace(/\D/g, '').length >= 7).slice(0, 5);
  const addressFound = (bodyText.match(ADDRESS_RE) || [])[0] || null;

  // Check for contact form
  const hasContactForm = !!($('form').length && ($('input[type="email"]').length || $('input[name*="email"]').length || $('textarea').length));

  // Check for map embed
  const hasMapEmbed = !!($('iframe[src*="google.com/maps"]').length || $('iframe[src*="maps.google"]').length || $('a[href*="maps.google"]').length || $('a[href*="goo.gl/maps"]').length);

  // --- Content signals ---
  const aboutKeywords = ['about us', 'our story', 'who we are', 'our mission', 'our company'];
  const teamKeywords = ['our team', 'meet the team', 'team members', 'founder', 'owner', 'ceo', 'president'];
  const testimonialKeywords = ['testimonial', 'review', 'what our clients say', 'what customers say', 'customer review', 'client review', '★', '⭐'];
  const certKeywords = ['certified', 'licensed', 'award', 'accredited', 'since ', 'years of experience', 'years in business', 'established'];

  const bodyLower = bodyText.toLowerCase();
  const hasAboutText = aboutKeywords.some(k => bodyLower.includes(k));
  const hasTeamSection = teamKeywords.some(k => bodyLower.includes(k));
  const hasTestimonials = testimonialKeywords.some(k => bodyLower.includes(k)) || !!$('[class*="testimonial"], [class*="review"], [class*="rating"]').length;
  const hasCertifications = certKeywords.some(k => bodyLower.includes(k));

  // Business name from H1 or title
  const h1Text = $('h1').first().text().trim();
  const logoAlt = $('img[class*="logo"], img[alt*="logo"], header img').first().attr('alt') || '';

  // --- Fetch sub-pages ---
  const pagesFound = [];
  const pagesNotFound = [];
  let aboutTextSnippet = '';
  let contactPageExists = false;

  const subPageResults = await Promise.allSettled(
    SUB_PAGES.map(async (path) => {
      const result = await fetchPage(`${base}${path}`);
      return { path, ...result };
    })
  );

  for (const r of subPageResults) {
    if (r.status !== 'fulfilled') continue;
    const { path, html: pageHtml, status } = r.value;
    if (status === 200 && pageHtml) {
      pagesFound.push(path);
      const $page = cheerio.load(pageHtml);
      const pageText = $page('main, article, .content, #content, body').text().trim();

      if (path.includes('about') && pageText.length > 20) {
        aboutTextSnippet = pageText.slice(0, 500);
      }
      if (path.includes('contact')) {
        contactPageExists = true;
        // Check contact page for additional info
        const contactText = $page('body').text();
        if (!emailsFound.length) emailsFound.push(...(contactText.match(EMAIL_RE) || []).slice(0, 3));
        if (!phonesFound.length) phonesFound.push(...(contactText.match(PHONE_RE) || []).filter(p => p.replace(/\D/g, '').length >= 7).slice(0, 3));
        if (!hasContactForm) {
          // re-check the contact page for forms
        }
      }
    } else {
      pagesNotFound.push(path);
    }
  }

  // --- Check broken internal links (sample first 20) ---
  const internalLinks = allLinks
    .filter(l => l.startsWith('/') || l.startsWith(base))
    .map(l => l.startsWith('/') ? `${base}${l}` : l)
    .slice(0, 20);

  const brokenLinks = [];
  const linkChecks = await Promise.allSettled(
    internalLinks.slice(0, 15).map(async (link) => {
      try {
        const res = await fetch(link, {
          method: 'HEAD',
          redirect: 'follow',
          signal: AbortSignal.timeout(5_000),
          headers: { 'User-Agent': UA },
        });
        if (res.status === 404) return link;
        return null;
      } catch {
        return null; // timeout or error ≠ broken
      }
    })
  );
  for (const r of linkChecks) {
    if (r.status === 'fulfilled' && r.value) brokenLinks.push(r.value);
  }

  // Check external links (sample)
  const externalLinks = allLinks
    .filter(l => l.startsWith('http') && !l.includes(new URL(base).hostname))
    .filter(l => !SOCIAL_PLATFORMS.some(s => l.includes(s)))
    .slice(0, 10);

  const brokenExternalLinks = [];
  const extChecks = await Promise.allSettled(
    externalLinks.slice(0, 5).map(async (link) => {
      try {
        const res = await fetch(link, {
          method: 'HEAD',
          redirect: 'follow',
          signal: AbortSignal.timeout(5_000),
          headers: { 'User-Agent': UA },
        });
        if (res.status >= 400) return link;
        return null;
      } catch {
        return null;
      }
    })
  );
  for (const r of extChecks) {
    if (r.status === 'fulfilled' && r.value) brokenExternalLinks.push(r.value);
  }

  // --- Accessibility checks ---
  const images = $('img');
  let imagesWithAlt = 0;
  let totalImages = 0;
  images.each((_i, el) => {
    totalImages++;
    if ($(el).attr('alt')) imagesWithAlt++;
  });

  // Font size check (rough)
  const bodyFontSize = extractFontSize($, homepage.html);

  return {
    url: resolvedUrl,
    homepage_loaded: true,
    load_time_ms: homepage.loadTime,
    pages_found: pagesFound,
    pages_not_found: pagesNotFound,
    meta: {
      title,
      description,
      viewport_tag: viewportTag,
      ssl: isHttps,
      favicon,
    },
    links: {
      navigation: [...new Set(navLinks)].slice(0, 20),
      social: [...new Set(socialLinks)],
      broken: brokenLinks,
      broken_external: brokenExternalLinks,
      external: externalLinks,
      footer_utility: footerLinks,
    },
    contact_info: {
      emails_found: [...new Set(emailsFound)],
      phones_found: [...new Set(phonesFound)],
      address_found: addressFound,
      has_contact_form: hasContactForm,
      has_map_embed: hasMapEmbed,
      contact_page_exists: contactPageExists,
    },
    content: {
      business_name_visible: !!(h1Text || logoAlt),
      business_name: h1Text || logoAlt || '',
      has_about_text: hasAboutText || aboutTextSnippet.length > 50,
      about_text_snippet: aboutTextSnippet,
      about_text_length: aboutTextSnippet.length,
      has_testimonials: hasTestimonials,
      has_team_section: hasTeamSection,
      has_certifications: hasCertifications,
    },
    accessibility: {
      total_images: totalImages,
      images_with_alt: imagesWithAlt,
      body_font_size: bodyFontSize,
    },
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function extractFontSize($, html) {
  // Check inline style on body
  const bodyStyle = $('body').attr('style') || '';
  const match = bodyStyle.match(/font-size:\s*(\d+)/);
  if (match) return parseInt(match[1], 10);

  // Check for font-size in <style> tags
  const styleMatch = html.match(/body\s*\{[^}]*font-size:\s*(\d+)/);
  if (styleMatch) return parseInt(styleMatch[1], 10);

  return 16; // browser default
}

function emptyResult(url, ssl, loadTime) {
  return {
    url,
    homepage_loaded: false,
    load_time_ms: loadTime,
    pages_found: [],
    pages_not_found: SUB_PAGES,
    meta: { title: '', description: '', viewport_tag: false, ssl, favicon: false },
    links: { navigation: [], social: [], broken: [], broken_external: [], external: [], footer_utility: [] },
    contact_info: { emails_found: [], phones_found: [], address_found: null, has_contact_form: false, has_map_embed: false, contact_page_exists: false },
    content: { business_name_visible: false, business_name: '', has_about_text: false, about_text_snippet: '', about_text_length: 0, has_testimonials: false, has_team_section: false, has_certifications: false },
    accessibility: { total_images: 0, images_with_alt: 0, body_font_size: 16 },
  };
}
