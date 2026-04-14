/**
 * Skill 4 — Audit Scorer
 *
 * Applies the 4-pillar rubric (Identity, Contact, Links, Design) to the
 * merged output of Skill 2 (Scraper) and Skill 3 (Analyzer).
 *
 * Total: 100 pts. 4 × 25. Partial credit allowed.
 * Every deducted point has a specific finding.
 */

/**
 * @param {object} scraped  Output from scraper.js
 * @param {object} analyzed Output from analyzer.js
 * @param {string} domain   The target domain
 * @returns {object} Scored audit result
 */
export function score(scraped, analyzed, domain) {
  const identity = scoreIdentity(scraped);
  const contact = scoreContact(scraped);
  const links = scoreLinks(scraped);
  const design = scoreDesign(scraped, analyzed);

  const totalScore = identity.score + contact.score + links.score + design.score;
  const grade = gradeFromScore(totalScore);

  // Top 3 issues — pick the worst findings across all pillars
  const allIssues = [
    ...identity.issues.map(i => ({ ...i, pillar: 'identity' })),
    ...contact.issues.map(i => ({ ...i, pillar: 'contact' })),
    ...links.issues.map(i => ({ ...i, pillar: 'links' })),
    ...design.issues.map(i => ({ ...i, pillar: 'design' })),
  ].sort((a, b) => b.impact - a.impact);

  const topIssues = allIssues.slice(0, 3).map(i => i.text);

  // Recommendations
  const recommendations = generateRecommendations(identity, contact, links, design);

  return {
    domain,
    scores: {
      identity: { score: identity.score, max: 25, findings: identity.findings },
      contact: { score: contact.score, max: 25, findings: contact.findings },
      links: { score: links.score, max: 25, findings: links.findings },
      design: { score: design.score, max: 25, findings: design.findings },
    },
    total_score: totalScore,
    grade,
    top_issues: topIssues,
    recommendations,
  };
}

// ---------------------------------------------------------------------------
// Pillar 1 — Identity (25 pts)
// ---------------------------------------------------------------------------

function scoreIdentity(scraped) {
  let pts = 0;
  const findings = [];
  const issues = [];

  // About page with 3+ sentences (7 pts)
  const aboutLen = scraped.content.about_text_length || 0;
  if (scraped.content.has_about_text && aboutLen > 200) {
    pts += 7;
    findings.push({ pass: true, text: 'About page exists with detailed business description' });
  } else if (scraped.content.has_about_text && aboutLen > 50) {
    pts += 3;
    findings.push({ pass: false, text: `About page exists but is thin (${Math.round(aboutLen / 5)} words approx.)` });
    issues.push({ text: 'About page lacks detail — should be at least 3 sentences with business description', impact: 5 });
  } else {
    findings.push({ pass: false, text: 'No about page or business description found' });
    issues.push({ text: 'No about page found — visitors can\'t learn who this business is', impact: 7 });
  }

  // Business name clearly visible (4 pts)
  if (scraped.content.business_name_visible) {
    pts += 4;
    findings.push({ pass: true, text: `Business name visible: "${scraped.content.business_name.slice(0, 50)}"` });
  } else if (scraped.meta.title) {
    pts += 2;
    findings.push({ pass: false, text: 'Business name found in title tag but not prominent on page' });
    issues.push({ text: 'Business name not prominently displayed on homepage', impact: 2 });
  } else {
    findings.push({ pass: false, text: 'Business name not clearly visible on homepage' });
    issues.push({ text: 'No business name visible on homepage', impact: 4 });
  }

  // Team / founder / owner info (5 pts)
  if (scraped.content.has_team_section) {
    pts += 5;
    findings.push({ pass: true, text: 'Team or founder information present' });
  } else {
    findings.push({ pass: false, text: 'No team, founder, or owner information found' });
    issues.push({ text: 'No team or founder info — a personal touch builds trust', impact: 4 });
  }

  // Testimonials / reviews / client logos (5 pts)
  if (scraped.content.has_testimonials) {
    pts += 5;
    findings.push({ pass: true, text: 'Customer testimonials or reviews present' });
  } else {
    findings.push({ pass: false, text: 'No testimonials, reviews, or client logos found' });
    issues.push({ text: 'No social proof (testimonials, reviews) — crucial for local businesses', impact: 5 });
  }

  // Certifications / awards / years in business (4 pts)
  if (scraped.content.has_certifications) {
    pts += 4;
    findings.push({ pass: true, text: 'Certifications, awards, or years in business mentioned' });
  } else {
    findings.push({ pass: false, text: 'No certifications, awards, or "years in business" found' });
    issues.push({ text: 'No trust credentials (certifications, awards, years in business)', impact: 3 });
  }

  return { score: pts, findings, issues };
}

// ---------------------------------------------------------------------------
// Pillar 2 — Contact (25 pts)
// ---------------------------------------------------------------------------

function scoreContact(scraped) {
  let pts = 0;
  const findings = [];
  const issues = [];

  // Phone visible (6 pts)
  if (scraped.contact_info.phones_found.length > 0) {
    pts += 6;
    findings.push({ pass: true, text: `Phone number found: ${scraped.contact_info.phones_found[0]}` });
  } else {
    findings.push({ pass: false, text: 'No phone number found on the site' });
    issues.push({ text: 'No phone number visible — critical for service businesses', impact: 6 });
  }

  // Email or contact form (6 pts)
  if (scraped.contact_info.emails_found.length > 0 || scraped.contact_info.has_contact_form) {
    pts += 6;
    if (scraped.contact_info.has_contact_form) {
      findings.push({ pass: true, text: 'Working contact form detected' });
    } else {
      findings.push({ pass: true, text: `Email address found: ${scraped.contact_info.emails_found[0]}` });
    }
  } else {
    findings.push({ pass: false, text: 'No email address or contact form found' });
    issues.push({ text: 'No email or contact form — no way for visitors to reach out digitally', impact: 6 });
  }

  // Physical address (5 pts)
  if (scraped.contact_info.address_found) {
    pts += 5;
    findings.push({ pass: true, text: `Physical address listed: ${scraped.contact_info.address_found.slice(0, 60)}` });
  } else {
    findings.push({ pass: false, text: 'No physical address found' });
    issues.push({ text: 'No physical address — hurts local SEO and trust', impact: 4 });
  }

  // Dedicated contact page (4 pts)
  if (scraped.contact_info.contact_page_exists) {
    pts += 4;
    findings.push({ pass: true, text: 'Dedicated contact page exists' });
  } else {
    findings.push({ pass: false, text: 'No dedicated contact page found (/contact or /contact-us)' });
    issues.push({ text: 'No dedicated contact page', impact: 3 });
  }

  // Map embed or directions (4 pts)
  if (scraped.contact_info.has_map_embed) {
    pts += 4;
    findings.push({ pass: true, text: 'Map embed or directions link present' });
  } else {
    findings.push({ pass: false, text: 'No map embed or directions link' });
    issues.push({ text: 'No map embed — easy addition that helps customers find the business', impact: 2 });
  }

  return { score: pts, findings, issues };
}

// ---------------------------------------------------------------------------
// Pillar 3 — Links & Navigation (25 pts)
// ---------------------------------------------------------------------------

function scoreLinks(scraped) {
  let pts = 0;
  const findings = [];
  const issues = [];

  // Nav with 3+ working links (7 pts)
  const navCount = scraped.links.navigation.length;
  if (navCount >= 3) {
    pts += 7;
    findings.push({ pass: true, text: `Navigation has ${navCount} links` });
  } else if (navCount >= 1) {
    pts += 3;
    findings.push({ pass: false, text: `Navigation has only ${navCount} link(s) — should have 3+` });
    issues.push({ text: `Navigation has only ${navCount} link(s) — visitors can't explore the site`, impact: 4 });
  } else {
    findings.push({ pass: false, text: 'No navigation links detected' });
    issues.push({ text: 'No navigation found — site has no clear structure', impact: 7 });
  }

  // No broken internal links (6 pts)
  const brokenCount = scraped.links.broken.length;
  if (brokenCount === 0) {
    pts += 6;
    findings.push({ pass: true, text: 'No broken internal links found' });
  } else {
    const deduct = Math.min(6, brokenCount * 2);
    pts += 6 - deduct;
    findings.push({ pass: false, text: `${brokenCount} broken internal link(s) found` });
    issues.push({ text: `${brokenCount} broken link(s) returning 404 — ${scraped.links.broken[0]}`, impact: brokenCount * 2 });
  }

  // Social media links (5 pts)
  const socialCount = scraped.links.social.length;
  if (socialCount >= 2) {
    pts += 5;
    findings.push({ pass: true, text: `${socialCount} social media links found` });
  } else if (socialCount === 1) {
    pts += 2;
    findings.push({ pass: false, text: 'Only 1 social media link — should have 2+' });
    issues.push({ text: 'Only 1 social media link present — add links to all active profiles', impact: 3 });
  } else {
    findings.push({ pass: false, text: 'No social media links found' });
    issues.push({ text: 'No social media links — missed opportunity for engagement', impact: 5 });
  }

  // Footer utility links (4 pts)
  const footerCount = scraped.links.footer_utility.length;
  if (footerCount >= 2) {
    pts += 4;
    findings.push({ pass: true, text: 'Footer has utility links (privacy, terms, etc.)' });
  } else if (footerCount === 1) {
    pts += 2;
    findings.push({ pass: false, text: 'Footer has minimal utility links' });
    issues.push({ text: 'Footer missing utility links (privacy policy, terms)', impact: 2 });
  } else {
    findings.push({ pass: false, text: 'No footer utility links (privacy, terms, sitemap)' });
    issues.push({ text: 'No footer utility links — missing privacy policy and terms', impact: 3 });
  }

  // External links functional (3 pts)
  const brokenExtCount = scraped.links.broken_external.length;
  if (brokenExtCount === 0) {
    pts += 3;
    findings.push({ pass: true, text: 'External links are functional' });
  } else {
    pts += Math.max(0, 3 - brokenExtCount);
    findings.push({ pass: false, text: `${brokenExtCount} broken external link(s)` });
    issues.push({ text: `${brokenExtCount} broken external link(s) found`, impact: 2 });
  }

  return { score: pts, findings, issues };
}

// ---------------------------------------------------------------------------
// Pillar 4 — Design & UX (25 pts)
// ---------------------------------------------------------------------------

function scoreDesign(scraped, analyzed) {
  let pts = 0;
  const findings = [];
  const issues = [];
  const visual = analyzed?.visual_analysis || {};

  // Mobile responsive (7 pts)
  if (scraped.meta.viewport_tag) {
    pts += 7;
    findings.push({ pass: true, text: 'Mobile viewport tag present — site adapts to mobile' });
  } else {
    findings.push({ pass: false, text: 'No mobile viewport tag — site won\'t adapt to mobile screens' });
    issues.push({ text: 'Not mobile responsive — over 60% of web traffic is mobile', impact: 8 });
  }

  // Modern visual design (6 pts) — vision score 6+/10
  const visualScore = visual.overall_score || 1;
  if (visualScore >= 6) {
    pts += 6;
    findings.push({ pass: true, text: `Visual design score: ${visualScore}/10 — ${visual.summary || 'Modern design'}` });
  } else if (visualScore >= 4) {
    pts += 3;
    findings.push({ pass: false, text: `Visual design score: ${visualScore}/10 — ${visual.summary || 'Dated design'}` });
    issues.push({ text: `Design looks outdated (scored ${visualScore}/10) — undermines credibility`, impact: 5 });
  } else {
    findings.push({ pass: false, text: `Visual design score: ${visualScore}/10 — ${visual.summary || 'Severely outdated'}` });
    issues.push({ text: `Design is severely outdated (scored ${visualScore}/10) — needs full redesign`, impact: 7 });
  }

  // SSL active (5 pts)
  if (scraped.meta.ssl) {
    pts += 5;
    findings.push({ pass: true, text: 'SSL certificate active (HTTPS)' });
  } else {
    findings.push({ pass: false, text: 'No SSL certificate — browsers show "Not Secure" warning' });
    issues.push({ text: 'No SSL certificate — browsers show "Not Secure" to every visitor', impact: 7 });
  }

  // Load time under 3s (4 pts)
  const loadMs = scraped.load_time_ms || 0;
  const loadSec = (loadMs / 1000).toFixed(1);
  if (loadMs > 0 && loadMs <= 3000) {
    pts += 4;
    findings.push({ pass: true, text: `Page loads in ${loadSec}s` });
  } else if (loadMs > 3000 && loadMs <= 5000) {
    pts += 2;
    findings.push({ pass: false, text: `Page loads in ${loadSec}s — should be under 3s` });
    issues.push({ text: `Slow load time (${loadSec}s) — visitors leave after 3 seconds`, impact: 3 });
  } else if (loadMs > 5000) {
    findings.push({ pass: false, text: `Page loads in ${loadSec}s — very slow` });
    issues.push({ text: `Very slow load time (${loadSec}s) — losing visitors before they see the page`, impact: 5 });
  } else {
    pts += 2; // Unknown, give partial credit
    findings.push({ pass: true, text: 'Load time could not be measured — partial credit given' });
  }

  // Accessibility: alt text + font ≥ 14px (3 pts)
  const altRatio = scraped.accessibility.total_images > 0
    ? scraped.accessibility.images_with_alt / scraped.accessibility.total_images
    : 1;
  const fontSize = scraped.accessibility.body_font_size || 16;

  let accPts = 0;
  if (altRatio >= 0.8) accPts += 1.5;
  else if (altRatio >= 0.5) accPts += 0.5;

  if (fontSize >= 14) accPts += 1.5;
  else accPts += 0;

  pts += Math.round(accPts);

  if (altRatio < 0.5 && scraped.accessibility.total_images > 0) {
    findings.push({ pass: false, text: `Only ${Math.round(altRatio * 100)}% of images have alt text` });
    issues.push({ text: 'Missing alt text on images — hurts accessibility and SEO', impact: 2 });
  } else {
    findings.push({ pass: true, text: 'Images have alt text' });
  }
  if (fontSize < 14) {
    findings.push({ pass: false, text: `Body font size is ${fontSize}px — should be ≥ 14px` });
    issues.push({ text: `Font size too small (${fontSize}px) — hard to read`, impact: 2 });
  } else {
    findings.push({ pass: true, text: `Body font size is ${fontSize}px — readable` });
  }

  return { score: pts, findings, issues };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function gradeFromScore(score) {
  if (score >= 90) return 'A';
  if (score >= 75) return 'B';
  if (score >= 60) return 'C';
  if (score >= 40) return 'D';
  return 'F';
}

function generateRecommendations(identity, contact, links, design) {
  const recs = [];

  // Prioritize by impact
  const allIssues = [
    ...design.issues,
    ...contact.issues,
    ...identity.issues,
    ...links.issues,
  ].sort((a, b) => b.impact - a.impact);

  const seen = new Set();
  for (const issue of allIssues) {
    let rec = null;
    if (issue.text.includes('SSL') && !seen.has('ssl')) {
      rec = 'Add an SSL certificate — free via Let\'s Encrypt or Cloudflare. Removes the "Not Secure" browser warning.';
      seen.add('ssl');
    } else if (issue.text.includes('mobile') && !seen.has('mobile')) {
      rec = 'Rebuild with a mobile-first framework (or add responsive CSS). Over 60% of visits are from phones.';
      seen.add('mobile');
    } else if (issue.text.includes('design') && !seen.has('design')) {
      rec = 'Invest in a modern redesign — even a clean template upgrade dramatically improves first impressions.';
      seen.add('design');
    } else if (issue.text.includes('testimonial') && !seen.has('testimonials')) {
      rec = 'Add 3–5 customer testimonials with names and photos. Social proof is the #1 trust signal for local businesses.';
      seen.add('testimonials');
    } else if (issue.text.includes('about') && !seen.has('about')) {
      rec = 'Create a detailed About page with your story, founding year, and what makes you different.';
      seen.add('about');
    } else if (issue.text.includes('phone') && !seen.has('phone')) {
      rec = 'Add your phone number to the header — make it click-to-call on mobile.';
      seen.add('phone');
    } else if (issue.text.includes('social') && !seen.has('social')) {
      rec = 'Add links to your active social media profiles in the header or footer.';
      seen.add('social');
    } else if (issue.text.includes('team') && !seen.has('team')) {
      rec = 'Add a team or founder section — people trust businesses with faces behind them.';
      seen.add('team');
    } else if (issue.text.includes('load time') && !seen.has('speed')) {
      rec = 'Optimize page speed — compress images, enable caching, consider a CDN.';
      seen.add('speed');
    }
    if (rec) recs.push(rec);
    if (recs.length >= 5) break;
  }

  return recs;
}
