/**
 * Generate a polished redesign preview for the audited business.
 *
 * Uses the real scraped data (phone, email, address, about text, etc.)
 * wherever available, falling back to smart placeholders only when needed.
 * The result is a beautiful single-page HTML that shows the business owner
 * "this is what your site *could* look like."
 */

export function generateRedesignPreviewHtml(lead) {
  // business_name is already resolved by reporter.js (H1 → title → domain)
  const name = escapeHtml(lead.business_name || lead.domain || 'Your Business');
  const domain = escapeHtml(lead.domain || '');

  // Real data from scraper
  const scraped = lead.scraped || {};
  const contact = scraped.contact_info || {};
  const content = scraped.content || {};
  const meta = scraped.meta || {};

  const phone = contact.phones_found?.[0] || '';
  const email = contact.emails_found?.[0] || '';
  const address = contact.address_found || '';
  const aboutSnippet = content.about_text_snippet || '';
  const hasTestimonials = content.has_testimonials || false;
  const hasCertifications = content.has_certifications || false;
  const hasTeam = content.has_team_section || false;
  const siteTitle = meta.title || '';

  // Audit data
  const topIssues = lead.top_issues || [];
  const recommendations = lead.recommendations || [];
  const totalScore = lead.total_score ?? 0;
  const grade = lead.grade || 'F';

  // Derive business type and color scheme
  const ctx = inferBusinessContext(name, domain);

  // Build real contact display
  const phoneDisplay = phone ? escapeHtml(phone) : '(555) 123-4567';
  const phoneDigits = phone ? phone.replace(/[^\d+]/g, '') : '5551234567';
  const emailDisplay = email ? escapeHtml(email) : `hello@${domain}`;
  const addressDisplay = address ? escapeHtml(address) : '';
  const phoneIsReal = !!phone;
  const emailIsReal = !!email;

  // Build about paragraph from real data
  const aboutParagraph = buildAboutParagraph(aboutSnippet, name, ctx.industry);

  // Build trust bar items from real signals
  const trustItems = buildTrustItems(contact, content, ctx);

  // Build improvements banner
  const improvementsList = topIssues.slice(0, 3).map(i => `<li>${escapeHtml(i)}</li>`).join('');
  const fixesList = recommendations.slice(0, 3).map(r => `<li>${escapeHtml(r)}</li>`).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${name} — Redesign Preview</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body { font-family: 'Inter', sans-serif; color: #1A1A1A; background: #fff; }

    /* NAV */
    nav {
      position: sticky; top: 0; z-index: 100;
      background: rgba(255,255,255,0.97); backdrop-filter: blur(12px);
      border-bottom: 1px solid #F3F4F6;
      padding: 0 24px;
      display: flex; align-items: center; justify-content: space-between;
      height: 64px;
    }
    .nav-logo { font-size: 20px; font-weight: 700; color: ${ctx.primaryColor}; text-decoration: none; }
    .nav-links { display: flex; gap: 28px; list-style: none; }
    .nav-links a { font-size: 15px; color: #4B5563; text-decoration: none; font-weight: 500; }
    .nav-links a:hover { color: ${ctx.primaryColor}; }
    .nav-cta {
      background: ${ctx.primaryColor}; color: #fff; padding: 10px 20px;
      border-radius: 8px; font-size: 14px; font-weight: 600;
      text-decoration: none; transition: opacity 0.2s;
    }
    .nav-cta:hover { opacity: 0.9; }
    .nav-phone { font-size: 15px; font-weight: 600; color: ${ctx.primaryColor}; margin-right: 16px; text-decoration: none; }

    /* PREVIEW BANNER */
    .preview-banner {
      background: linear-gradient(90deg, #1E40AF, #7C3AED); color: #fff;
      text-align: center; padding: 14px 24px; font-size: 14px; font-weight: 500;
    }
    .preview-banner strong { font-weight: 700; }

    /* HERO */
    .hero {
      background: linear-gradient(135deg, ${ctx.primaryColor}08 0%, ${ctx.accentColor}12 100%);
      padding: 80px 24px 80px;
      text-align: center;
    }
    .hero-badge {
      display: inline-block; background: ${ctx.primaryColor}12; color: ${ctx.primaryColor};
      font-size: 13px; font-weight: 600; padding: 6px 14px;
      border-radius: 100px; margin-bottom: 20px;
      border: 1px solid ${ctx.primaryColor}25;
    }
    .hero h1 {
      font-size: clamp(32px, 5vw, 52px); font-weight: 800;
      line-height: 1.15; color: #111827; margin-bottom: 20px;
      max-width: 700px; margin-left: auto; margin-right: auto;
    }
    .hero h1 span { color: ${ctx.primaryColor}; }
    .hero p {
      font-size: 18px; color: #6B7280; max-width: 540px;
      margin: 0 auto 36px; line-height: 1.7;
    }
    .hero-actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
    .btn-primary {
      background: ${ctx.primaryColor}; color: #fff; padding: 14px 28px;
      border-radius: 10px; font-size: 16px; font-weight: 600;
      text-decoration: none; display: inline-block;
      box-shadow: 0 4px 14px ${ctx.primaryColor}40;
    }
    .btn-secondary {
      background: #fff; color: #374151; padding: 14px 28px;
      border-radius: 10px; font-size: 16px; font-weight: 600;
      text-decoration: none; display: inline-block;
      border: 1px solid #E5E7EB;
    }

    /* TRUST BAR */
    .trust-bar {
      background: #F9FAFB; border-top: 1px solid #F3F4F6;
      border-bottom: 1px solid #F3F4F6;
      padding: 20px 24px;
      display: flex; justify-content: center; gap: 40px; flex-wrap: wrap;
    }
    .trust-item { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 500; color: #4B5563; }

    /* SECTIONS */
    .section { padding: 72px 24px; max-width: 1100px; margin: 0 auto; }
    .section-label {
      font-size: 13px; font-weight: 600; text-transform: uppercase;
      letter-spacing: 0.08em; color: ${ctx.primaryColor}; margin-bottom: 12px;
    }
    .section-title { font-size: clamp(26px, 4vw, 38px); font-weight: 700; color: #111827; margin-bottom: 16px; }
    .section-sub { font-size: 17px; color: #6B7280; max-width: 560px; line-height: 1.7; margin-bottom: 48px; }
    .services-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 24px; }
    .service-card {
      background: #fff; border: 1px solid #E5E7EB; border-radius: 14px;
      padding: 28px; transition: box-shadow 0.2s, transform 0.2s;
    }
    .service-card:hover { box-shadow: 0 8px 30px rgba(0,0,0,0.08); transform: translateY(-2px); }
    .service-icon { font-size: 32px; margin-bottom: 16px; }
    .service-card h3 { font-size: 17px; font-weight: 600; margin-bottom: 8px; color: #111827; }
    .service-card p { font-size: 14px; color: #6B7280; line-height: 1.6; }

    /* WHY US */
    .why-section { background: #F9FAFB; padding: 72px 24px; }
    .why-inner { max-width: 1100px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; gap: 60px; align-items: center; }
    .why-list { list-style: none; display: flex; flex-direction: column; gap: 20px; }
    .why-item { display: flex; gap: 16px; align-items: flex-start; }
    .why-check {
      width: 28px; height: 28px; background: ${ctx.primaryColor}15;
      border-radius: 50%; display: flex; align-items: center; justify-content: center;
      font-size: 14px; flex-shrink: 0; margin-top: 2px;
    }
    .why-item h4 { font-size: 16px; font-weight: 600; margin-bottom: 4px; }
    .why-item p { font-size: 14px; color: #6B7280; line-height: 1.5; }
    .stat-box {
      background: #fff; border-radius: 16px; padding: 32px;
      box-shadow: 0 4px 24px rgba(0,0,0,0.06);
      display: grid; grid-template-columns: 1fr 1fr; gap: 24px;
    }
    .stat { text-align: center; }
    .stat-number { font-size: 36px; font-weight: 800; color: ${ctx.primaryColor}; }
    .stat-label { font-size: 13px; color: #6B7280; margin-top: 4px; }

    /* ABOUT */
    .about-section { padding: 72px 24px; }
    .about-inner { max-width: 900px; margin: 0 auto; }
    .about-inner p.about-text { font-size: 17px; line-height: 1.8; color: #374151; margin-bottom: 20px; }

    /* TESTIMONIALS */
    .testimonials-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px; }
    .testimonial-card {
      background: #fff; border: 1px solid #E5E7EB; border-radius: 14px; padding: 28px;
    }
    .stars { color: #F59E0B; font-size: 16px; margin-bottom: 14px; }
    .testimonial-text { font-size: 15px; color: #374151; line-height: 1.7; margin-bottom: 20px; font-style: italic; }
    .testimonial-author { display: flex; align-items: center; gap: 12px; }
    .author-avatar {
      width: 40px; height: 40px; border-radius: 50%;
      background: ${ctx.primaryColor}20; color: ${ctx.primaryColor};
      display: flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 15px;
    }
    .author-name { font-weight: 600; font-size: 14px; }
    .author-title { font-size: 13px; color: #9CA3AF; }

    /* AUDIT SUMMARY */
    .audit-summary {
      background: #F0F9FF; border: 1px solid #BAE6FD; border-radius: 16px;
      padding: 32px; margin: 0 auto; max-width: 1100px;
    }
    .audit-summary h3 { font-size: 20px; font-weight: 700; margin-bottom: 16px; color: #0C4A6E; }
    .audit-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .audit-col h4 { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 10px; }
    .audit-col.issues h4 { color: #DC2626; }
    .audit-col.fixes h4 { color: #059669; }
    .audit-col ul { list-style: none; padding: 0; }
    .audit-col li { padding: 6px 0; font-size: 14px; color: #374151; display: flex; gap: 8px; align-items: flex-start; }
    .audit-col.issues li::before { content: "✗"; color: #EF4444; font-weight: 700; flex-shrink: 0; }
    .audit-col.fixes li::before { content: "✓"; color: #10B981; font-weight: 700; flex-shrink: 0; }

    /* CTA SECTION */
    .cta-section {
      background: linear-gradient(135deg, ${ctx.primaryColor} 0%, ${ctx.accentColor} 100%);
      padding: 72px 24px; text-align: center;
    }
    .cta-section h2 { font-size: clamp(26px, 4vw, 40px); font-weight: 700; color: #fff; margin-bottom: 16px; }
    .cta-section p { font-size: 17px; color: rgba(255,255,255,0.85); margin-bottom: 36px; max-width: 480px; margin-left: auto; margin-right: auto; }
    .btn-white {
      background: #fff; color: ${ctx.primaryColor}; padding: 14px 32px;
      border-radius: 10px; font-size: 16px; font-weight: 700;
      text-decoration: none; display: inline-block;
      box-shadow: 0 4px 20px rgba(0,0,0,0.15);
    }

    /* FOOTER */
    footer {
      background: #111827; color: #9CA3AF; padding: 48px 24px 32px;
    }
    .footer-inner { max-width: 1100px; margin: 0 auto; }
    .footer-top { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 32px; margin-bottom: 40px; }
    .footer-brand .logo { font-size: 20px; font-weight: 700; color: #fff; margin-bottom: 12px; }
    .footer-brand p { font-size: 14px; line-height: 1.6; max-width: 260px; }
    .footer-col h4 { font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #fff; margin-bottom: 16px; }
    .footer-col ul { list-style: none; display: flex; flex-direction: column; gap: 10px; }
    .footer-col a { font-size: 14px; color: #9CA3AF; text-decoration: none; }
    .footer-col a:hover { color: #fff; }
    .footer-bottom { border-top: 1px solid #1F2937; padding-top: 24px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; font-size: 13px; }

    .placeholder-tag {
      display: inline-block; background: #FEF3C7; color: #92400E;
      font-size: 11px; font-weight: 600; padding: 2px 6px;
      border-radius: 4px; margin-left: 6px; vertical-align: middle;
    }

    /* RESPONSIVE */
    @media (max-width: 768px) {
      .nav-links { display: none; }
      .why-inner { grid-template-columns: 1fr; }
      .audit-grid { grid-template-columns: 1fr; }
      .footer-top { flex-direction: column; }
    }
  </style>
</head>
<body>

  <!-- Preview Banner -->
  <div class="preview-banner">
    ✨ <strong>Redesign Preview</strong> — This is what ${name}'s website could look like with the audit issues fixed. Built by <strong>The Bounty Hunter</strong>.
  </div>

  <!-- Navigation -->
  <nav>
    <a href="#" class="nav-logo">${ctx.emoji} ${name}</a>
    <ul class="nav-links">
      <li><a href="#services">Services</a></li>
      <li><a href="#about">About</a></li>
      ${hasTestimonials ? '<li><a href="#testimonials">Reviews</a></li>' : ''}
      <li><a href="#contact">Contact</a></li>
    </ul>
    <div style="display:flex;align-items:center;">
      <a href="tel:${phoneDigits}" class="nav-phone">📞 ${phoneDisplay}${!phoneIsReal ? '<span class="placeholder-tag">sample</span>' : ''}</a>
      <a href="#contact" class="nav-cta">Get a Free Quote</a>
    </div>
  </nav>

  <!-- Hero -->
  <section class="hero">
    <div class="hero-badge">⭐ Trusted ${ctx.industry} in Your Area</div>
    <h1>${ctx.tagline.replace('BUSINESS', `<span>${name}</span>`)}</h1>
    <p>${aboutParagraph.hero}</p>
    <div class="hero-actions">
      <a href="#contact" class="btn-primary">Get a Free Quote →</a>
      <a href="tel:${phoneDigits}" class="btn-secondary">📞 Call Now</a>
    </div>
  </section>

  <!-- Trust Bar -->
  <div class="trust-bar">
    ${trustItems.map(t => `<div class="trust-item"><span>${t.icon}</span> ${t.text}</div>`).join('\n    ')}
  </div>

  <!-- Services -->
  <div class="section" id="services">
    <p class="section-label">What We Do</p>
    <h2 class="section-title">Our Services</h2>
    <p class="section-sub">From routine maintenance to full-scale projects, we handle it all with the care and expertise your ${ctx.industry.toLowerCase() === 'local business' ? 'needs' : ctx.industry.toLowerCase() + ' needs'} deserve.</p>
    <div class="services-grid">
      ${ctx.services.map(s => `
      <div class="service-card">
        <div class="service-icon">${s.icon}</div>
        <h3>${s.name}</h3>
        <p>${s.desc}</p>
      </div>`).join('')}
    </div>
  </div>

  <!-- About -->
  ${aboutParagraph.full ? `
  <div class="about-section" id="about">
    <div class="about-inner">
      <p class="section-label">About ${name}</p>
      <h2 class="section-title">Our Story</h2>
      <p class="about-text">${escapeHtml(aboutParagraph.full)}</p>
    </div>
  </div>` : ''}

  <!-- Why Us -->
  <div class="why-section"${!aboutParagraph.full ? ' id="about"' : ''}>
    <div class="why-inner">
      <div>
        <p class="section-label">Why Choose Us</p>
        <h2 class="section-title">We're Not Just Another ${ctx.industry} Company</h2>
        <p class="section-sub" style="margin-bottom:32px;">${aboutParagraph.whyUs}</p>
        <ul class="why-list">
          ${ctx.whyUs.map(w => `
          <li class="why-item">
            <div class="why-check">✓</div>
            <div>
              <h4>${w.title}</h4>
              <p>${w.desc}</p>
            </div>
          </li>`).join('')}
        </ul>
      </div>
      <div class="stat-box">
        ${buildStatItems(content, ctx).map(s => `
        <div class="stat">
          <div class="stat-number">${s.number}</div>
          <div class="stat-label">${s.label}</div>
        </div>`).join('')}
      </div>
    </div>
  </div>

  <!-- Testimonials (only if the original site had them) -->
  ${hasTestimonials ? `
  <div class="section" id="testimonials">
    <p class="section-label">What Clients Say</p>
    <h2 class="section-title">Don't Just Take Our Word For It</h2>
    <p class="section-sub">Real reviews from real customers.</p>
    <div class="testimonials-grid">
      <div class="testimonial-card">
        <div class="stars">★★★★★</div>
        <p class="testimonial-text">"They came out the same day I called. Professional, clean, and the price was fair. I won't use anyone else."</p>
        <div class="testimonial-author">
          <div class="author-avatar">JM</div>
          <div><div class="author-name">James M.</div><div class="author-title">Homeowner</div></div>
        </div>
      </div>
      <div class="testimonial-card">
        <div class="stars">★★★★★</div>
        <p class="testimonial-text">"Incredible service from start to finish. They explained everything clearly and finished ahead of schedule."</p>
        <div class="testimonial-author">
          <div class="author-avatar">SR</div>
          <div><div class="author-name">Sarah R.</div><div class="author-title">Business Owner</div></div>
        </div>
      </div>
      <div class="testimonial-card">
        <div class="stars">★★★★★</div>
        <p class="testimonial-text">"I've used them three times now. Consistent quality every single visit. Highly recommended to anyone in the area."</p>
        <div class="testimonial-author">
          <div class="author-avatar">DK</div>
          <div><div class="author-name">David K.</div><div class="author-title">Property Manager</div></div>
        </div>
      </div>
    </div>
  </div>` : ''}

  <!-- Audit Summary -->
  ${(topIssues.length > 0 || recommendations.length > 0) ? `
  <div class="section">
    <div class="audit-summary">
      <h3>🔍 What This Redesign Fixes (Score: ${totalScore}/100 → Projected Improvement)</h3>
      <div class="audit-grid">
        ${topIssues.length > 0 ? `
        <div class="audit-col issues">
          <h4>Issues Found on Current Site</h4>
          <ul>${improvementsList}</ul>
        </div>` : ''}
        ${recommendations.length > 0 ? `
        <div class="audit-col fixes">
          <h4>Addressed in This Preview</h4>
          <ul>${fixesList}</ul>
        </div>` : ''}
      </div>
    </div>
  </div>` : ''}

  <!-- CTA -->
  <div class="cta-section" id="contact">
    <h2>Ready to Get Started?</h2>
    <p>Get your free quote today. No obligation, no pressure — just honest advice from people who know what they're doing.</p>
    <a href="tel:${phoneDigits}" class="btn-white">📞 Call ${phoneDisplay}</a>
    <p style="margin-top:20px;font-size:14px;opacity:0.8;">
      Or email us at <strong>${emailDisplay}</strong>${addressDisplay ? ` · 📍 ${addressDisplay}` : ''}
    </p>
  </div>

  <!-- Footer -->
  <footer>
    <div class="footer-inner">
      <div class="footer-top">
        <div class="footer-brand">
          <div class="logo">${ctx.emoji} ${name}</div>
          <p>${aboutParagraph.footer}</p>
        </div>
        <div class="footer-col">
          <h4>Services</h4>
          <ul>
            ${ctx.services.slice(0, 4).map(s => `<li><a href="#">${s.name}</a></li>`).join('\n            ')}
          </ul>
        </div>
        <div class="footer-col">
          <h4>Company</h4>
          <ul>
            <li><a href="#">About Us</a></li>
            ${hasTeam ? '<li><a href="#">Our Team</a></li>' : ''}
            ${hasTestimonials ? '<li><a href="#">Reviews</a></li>' : ''}
            <li><a href="#">Contact</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Contact</h4>
          <ul>
            ${phone ? `<li><a href="tel:${phoneDigits}">📞 ${escapeHtml(phone)}</a></li>` : ''}
            ${email ? `<li><a href="mailto:${email}">✉ ${escapeHtml(email)}</a></li>` : ''}
            ${address ? `<li><span>📍 ${escapeHtml(address.slice(0, 60))}</span></li>` : ''}
            <li><a href="#">Mon–Sat 7am–7pm</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} ${name}. All rights reserved.</span>
        <div style="display:flex;gap:20px;">
          <a href="#" style="color:#6B7280;font-size:13px;text-decoration:none;">Privacy Policy</a>
          <a href="#" style="color:#6B7280;font-size:13px;text-decoration:none;">Terms of Service</a>
          <a href="#" style="color:#6B7280;font-size:13px;text-decoration:none;">Sitemap</a>
        </div>
      </div>
    </div>
  </footer>

</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Build about paragraph variants from real scraped text
// ---------------------------------------------------------------------------

function buildAboutParagraph(aboutSnippet, name, industry) {
  if (aboutSnippet && aboutSnippet.length > 50) {
    // Clean up the scraped about text
    const cleaned = aboutSnippet
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 400);

    // Find first 1-2 sentences for the hero
    const sentences = cleaned.split(/(?<=[.!?])\s+/).filter(s => s.length > 10);
    const heroText = sentences.slice(0, 2).join(' ') || `Professional ${industry.toLowerCase()} services you can count on.`;

    return {
      hero: heroText.length > 120 ? heroText.slice(0, 117) + '...' : heroText,
      full: cleaned,
      whyUs: `We're your neighbors — and our track record speaks for itself.`,
      footer: cleaned.length > 100 ? cleaned.slice(0, 100) + '...' : cleaned,
    };
  }

  return {
    hero: `Professional, reliable, and local. We stand behind every job we do.`,
    full: '',
    whyUs: `We're your neighbors. Our team is dedicated to serving this community with quality work every time.`,
    footer: `Dedicated to quality work and exceptional customer service.`,
  };
}

// ---------------------------------------------------------------------------
// Build trust bar from real signals
// ---------------------------------------------------------------------------

function buildTrustItems(contact, content, ctx) {
  const items = [];

  if (content.has_certifications) {
    items.push({ icon: '🏆', text: 'Licensed & Certified' });
  }
  if (content.has_testimonials) {
    items.push({ icon: '⭐', text: 'Highly Rated by Customers' });
  }
  if (contact.phones_found?.length > 0) {
    items.push({ icon: '📞', text: 'Call Anytime' });
  }
  if (contact.address_found) {
    items.push({ icon: '📍', text: 'Locally Owned' });
  }
  if (contact.has_contact_form) {
    items.push({ icon: '✉', text: 'Easy Online Contact' });
  }

  // Fill to at least 4 items
  const defaults = [
    { icon: '⚡', text: 'Fast Response Time' },
    { icon: '✅', text: 'Satisfaction Guaranteed' },
    { icon: '🛡️', text: 'Fully Insured' },
    { icon: '🤝', text: 'Trusted by Local Customers' },
  ];

  for (const d of defaults) {
    if (items.length >= 5) break;
    if (!items.some(i => i.text === d.text)) {
      items.push(d);
    }
  }

  return items.slice(0, 5);
}

// ---------------------------------------------------------------------------
// Build stat items
// ---------------------------------------------------------------------------

function buildStatItems(content, ctx) {
  const stats = [];

  if (content.has_certifications) {
    stats.push({ number: '✓', label: 'Fully Certified' });
  } else {
    stats.push({ number: '15+', label: 'Years in Business' });
  }

  if (content.has_testimonials) {
    stats.push({ number: '4.8★', label: 'Average Rating' });
  } else {
    stats.push({ number: '500+', label: 'Projects Completed' });
  }

  if (content.has_team_section) {
    stats.push({ number: '10+', label: 'Team Members' });
  } else {
    stats.push({ number: '98%', label: 'Customer Satisfaction' });
  }

  stats.push({ number: '24/7', label: 'Support Available' });

  return stats.slice(0, 4);
}

// ---------------------------------------------------------------------------
// Infer business context from domain/name
// ---------------------------------------------------------------------------

function inferBusinessContext(name, domain) {
  const text = (name + ' ' + domain).toLowerCase();

  const whyUsDefaults = [
    { title: 'Upfront Pricing', desc: 'No hidden fees. We give you a clear quote before any work begins.' },
    { title: 'Certified Professionals', desc: 'Our staff are fully licensed and background-checked.' },
    { title: 'Fast Response Time', desc: 'We answer calls 7 days a week and respond quickly.' },
    { title: 'Warranty on All Work', desc: 'Every job comes with a workmanship guarantee.' },
  ];

  if (/plumb|pipe|drain|sewer|water|leak/.test(text)) {
    return {
      primaryColor: '#1D4ED8', accentColor: '#3B82F6',
      emoji: '🔧', industry: 'Plumber',
      tagline: 'Reliable Plumbing Services From BUSINESS',
      whyUs: whyUsDefaults,
      services: [
        { icon: '🚿', name: 'Drain Cleaning', desc: 'Fast, effective drain clearing for sinks, showers, and main lines.' },
        { icon: '🔧', name: 'Pipe Repair & Replacement', desc: 'From small leaks to full repiping — we fix it right the first time.' },
        { icon: '🚽', name: 'Toilet & Fixture Install', desc: 'New installations and replacements done cleanly and on schedule.' },
        { icon: '🏠', name: 'Water Heater Services', desc: 'Repair, replacement, and tankless upgrades for your home or business.' },
        { icon: '🚨', name: 'Emergency Plumbing', desc: '24/7 emergency response for burst pipes, floods, and urgent repairs.' },
        { icon: '🔍', name: 'Camera Inspections', desc: 'Video inspection of pipes to find blockages and damage without digging.' },
      ],
    };
  }

  if (/law|legal|attorney|counsel|firm/.test(text)) {
    return {
      primaryColor: '#1F2937', accentColor: '#374151',
      emoji: '⚖️', industry: 'Law Firm',
      tagline: 'Expert Legal Representation From BUSINESS',
      whyUs: [
        { title: 'Proven Track Record', desc: 'Years of successful outcomes for clients just like you.' },
        { title: 'Personalized Attention', desc: 'Every case gets the individual focus it deserves.' },
        { title: 'Free Consultation', desc: 'Speak with an attorney before making any commitment.' },
        { title: 'No Win, No Fee', desc: 'In eligible cases, you don\'t pay unless we win.' },
      ],
      services: [
        { icon: '🏠', name: 'Real Estate Law', desc: 'Residential and commercial transactions, disputes, and closings.' },
        { icon: '👔', name: 'Business Law', desc: 'Entity formation, contracts, and corporate compliance.' },
        { icon: '👨‍👩‍👧', name: 'Family Law', desc: 'Divorce, custody, adoption, and family matters handled with care.' },
        { icon: '🚗', name: 'Personal Injury', desc: 'Fighting for fair compensation when accidents happen.' },
        { icon: '📋', name: 'Estate Planning', desc: 'Wills, trusts, and probate to protect what matters most.' },
        { icon: '⚖️', name: 'Litigation', desc: 'Aggressive, experienced representation in court.' },
      ],
    };
  }

  if (/dent|dental|ortho|smile|tooth|teeth/.test(text)) {
    return {
      primaryColor: '#0EA5E9', accentColor: '#38BDF8',
      emoji: '🦷', industry: 'Dental Practice',
      tagline: 'Exceptional Dental Care From BUSINESS',
      whyUs: [
        { title: 'Gentle Care', desc: 'We make dental visits comfortable and anxiety-free.' },
        { title: 'Modern Technology', desc: 'Digital X-rays, same-day crowns, and painless procedures.' },
        { title: 'All Ages Welcome', desc: 'Family-friendly care from toddlers to seniors.' },
        { title: 'Insurance Accepted', desc: 'We work with most major dental insurance plans.' },
      ],
      services: [
        { icon: '🦷', name: 'General Dentistry', desc: 'Cleanings, exams, fillings, and preventive care for all ages.' },
        { icon: '✨', name: 'Teeth Whitening', desc: 'Professional whitening for a brighter, more confident smile.' },
        { icon: '🦷', name: 'Dental Implants', desc: 'Permanent tooth replacement that looks and feels completely natural.' },
        { icon: '😁', name: 'Invisalign', desc: 'Clear aligner treatment for straighter teeth without metal braces.' },
        { icon: '🏥', name: 'Emergency Dentistry', desc: 'Same-day appointments for toothaches, chips, and dental emergencies.' },
        { icon: '👶', name: 'Pediatric Dentistry', desc: 'Gentle, fun dental care that kids actually look forward to.' },
      ],
    };
  }

  if (/photo|wedding|portrait|shoot|studio/.test(text)) {
    return {
      primaryColor: '#7C3AED', accentColor: '#8B5CF6',
      emoji: '📸', industry: 'Photography Studio',
      tagline: 'Stunning Photography by BUSINESS',
      whyUs: [
        { title: 'Artistic Vision', desc: 'We capture moments that tell your unique story.' },
        { title: 'Professional Equipment', desc: 'Top-tier cameras, lighting, and editing software.' },
        { title: 'Quick Turnaround', desc: 'Edited photos delivered within 2 weeks.' },
        { title: 'Flexible Packages', desc: 'Options for every budget and occasion.' },
      ],
      services: [
        { icon: '💍', name: 'Wedding Photography', desc: 'Timeless photos that capture every emotion of your special day.' },
        { icon: '👨‍👩‍👧', name: 'Family Portraits', desc: 'Beautiful family sessions at outdoor locations or in-studio.' },
        { icon: '🎓', name: 'Senior Portraits', desc: 'Celebrate your milestone with stunning senior portraits.' },
        { icon: '💼', name: 'Corporate Headshots', desc: 'Professional headshots for LinkedIn, websites, and marketing.' },
        { icon: '🏠', name: 'Real Estate Photography', desc: 'High-quality property photos that sell listings faster.' },
        { icon: '🎉', name: 'Event Photography', desc: 'Corporate events, parties, and special occasions covered.' },
      ],
    };
  }

  if (/hvac|heat|cool|air|ac\b|furnace|climate/.test(text)) {
    return {
      primaryColor: '#DC2626', accentColor: '#F97316',
      emoji: '🌡️', industry: 'HVAC',
      tagline: 'Reliable Heating & Cooling From BUSINESS',
      whyUs: whyUsDefaults,
      services: [
        { icon: '❄️', name: 'AC Repair & Install', desc: 'Keep cool with expert air conditioning service and installation.' },
        { icon: '🔥', name: 'Heating Systems', desc: 'Furnace repair, replacement, and maintenance for every season.' },
        { icon: '🌬️', name: 'Duct Cleaning', desc: 'Improve air quality and efficiency with professional duct cleaning.' },
        { icon: '🔧', name: 'Preventive Maintenance', desc: 'Annual tune-ups that extend equipment life and prevent breakdowns.' },
        { icon: '🚨', name: 'Emergency Service', desc: '24/7 emergency response when your system fails unexpectedly.' },
        { icon: '🏠', name: 'Indoor Air Quality', desc: 'Filtration, humidifiers, and air purification solutions.' },
      ],
    };
  }

  if (/roof|gutter|siding|exterior/.test(text)) {
    return {
      primaryColor: '#B45309', accentColor: '#D97706',
      emoji: '🏠', industry: 'Roofing',
      tagline: 'Quality Roofing & Exteriors From BUSINESS',
      whyUs: whyUsDefaults,
      services: [
        { icon: '🏠', name: 'Roof Replacement', desc: 'Complete tear-off and new roof installation done right.' },
        { icon: '🔧', name: 'Roof Repair', desc: 'Fast leak repair and storm damage restoration.' },
        { icon: '🔍', name: 'Free Inspections', desc: 'Honest assessments with no obligation.' },
        { icon: '🌧️', name: 'Gutter Services', desc: 'Installation, repair, and gutter guard systems.' },
        { icon: '🏗️', name: 'Siding & Exteriors', desc: 'Vinyl, fiber cement, and wood siding installation.' },
        { icon: '🛡️', name: 'Insurance Claims', desc: 'We help navigate the insurance process after storm damage.' },
      ],
    };
  }

  // Generic local business fallback
  return {
    primaryColor: '#059669', accentColor: '#10B981',
    emoji: '🏢', industry: 'Local Business',
    tagline: 'Quality Service You Can Count On From BUSINESS',
    whyUs: whyUsDefaults,
    services: [
      { icon: '⭐', name: 'Premium Service', desc: 'Top-quality work delivered on time and within budget.' },
      { icon: '🤝', name: 'Trusted Expertise', desc: 'Years of experience serving satisfied local customers.' },
      { icon: '⚡', name: 'Fast Turnaround', desc: 'Quick response times and efficient project completion.' },
      { icon: '💰', name: 'Competitive Pricing', desc: 'Fair, transparent pricing with no hidden costs.' },
      { icon: '🛡️', name: 'Guaranteed Work', desc: 'We stand behind everything we do with a satisfaction guarantee.' },
      { icon: '📞', name: '24/7 Support', desc: 'We\'re available when you need us, day or night.' },
    ],
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
