/**
 * Generate a sample redesigned homepage for the audited business.
 * This is a lightweight, single-page HTML mockup that:
 *  - Fixes all the issues found in the audit
 *  - Shows what a modern version of their site could look like
 *  - Is included in the full report as a "what we'd build" preview
 */

export function generateSampleSiteHtml(lead) {
  const name = lead.business_name || lead.domain;
  const domain = lead.domain;

  // Derive business type and color scheme from domain/name
  const { primaryColor, accentColor, emoji, industry, tagline, services } = inferBusinessContext(name, domain);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${name} — Modern Website Preview</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body { font-family: 'Inter', sans-serif; color: #1A1A1A; background: #fff; }

    /* NAV */
    nav {
      position: sticky; top: 0; z-index: 100;
      background: #fff; border-bottom: 1px solid #F3F4F6;
      padding: 0 24px;
      display: flex; align-items: center; justify-content: space-between;
      height: 64px;
    }
    .nav-logo { font-size: 20px; font-weight: 700; color: ${primaryColor}; text-decoration: none; }
    .nav-links { display: flex; gap: 28px; list-style: none; }
    .nav-links a { font-size: 15px; color: #4B5563; text-decoration: none; font-weight: 500; }
    .nav-links a:hover { color: ${primaryColor}; }
    .nav-cta {
      background: ${primaryColor}; color: #fff; padding: 10px 20px;
      border-radius: 8px; font-size: 14px; font-weight: 600;
      text-decoration: none; transition: opacity 0.2s;
    }
    .nav-cta:hover { opacity: 0.9; }
    .nav-phone { font-size: 15px; font-weight: 600; color: ${primaryColor}; margin-right: 16px; }

    /* HERO */
    .hero {
      background: linear-gradient(135deg, ${primaryColor}10 0%, ${accentColor}15 100%);
      padding: 80px 24px 80px;
      text-align: center;
    }
    .hero-badge {
      display: inline-block; background: ${primaryColor}15; color: ${primaryColor};
      font-size: 13px; font-weight: 600; padding: 6px 14px;
      border-radius: 100px; margin-bottom: 20px;
      border: 1px solid ${primaryColor}30;
    }
    .hero h1 {
      font-size: clamp(32px, 5vw, 52px); font-weight: 800;
      line-height: 1.15; color: #111827; margin-bottom: 20px;
      max-width: 700px; margin-left: auto; margin-right: auto;
    }
    .hero h1 span { color: ${primaryColor}; }
    .hero p {
      font-size: 18px; color: #6B7280; max-width: 540px;
      margin: 0 auto 36px; line-height: 1.7;
    }
    .hero-actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
    .btn-primary {
      background: ${primaryColor}; color: #fff; padding: 14px 28px;
      border-radius: 10px; font-size: 16px; font-weight: 600;
      text-decoration: none; display: inline-block;
      box-shadow: 0 4px 14px ${primaryColor}40;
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
    .trust-icon { font-size: 18px; }

    /* SERVICES */
    .section { padding: 72px 24px; max-width: 1100px; margin: 0 auto; }
    .section-label {
      font-size: 13px; font-weight: 600; text-transform: uppercase;
      letter-spacing: 0.08em; color: ${primaryColor}; margin-bottom: 12px;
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
      width: 28px; height: 28px; background: ${primaryColor}15;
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
    .stat-number { font-size: 36px; font-weight: 800; color: ${primaryColor}; }
    .stat-label { font-size: 13px; color: #6B7280; margin-top: 4px; }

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
      background: ${primaryColor}20; color: ${primaryColor};
      display: flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 15px;
    }
    .author-name { font-weight: 600; font-size: 14px; }
    .author-title { font-size: 13px; color: #9CA3AF; }

    /* CTA SECTION */
    .cta-section {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${accentColor} 100%);
      padding: 72px 24px; text-align: center;
    }
    .cta-section h2 { font-size: clamp(26px, 4vw, 40px); font-weight: 700; color: #fff; margin-bottom: 16px; }
    .cta-section p { font-size: 17px; color: rgba(255,255,255,0.85); margin-bottom: 36px; max-width: 480px; margin-left: auto; margin-right: auto; }
    .btn-white {
      background: #fff; color: ${primaryColor}; padding: 14px 32px;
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

    /* PREVIEW BANNER */
    .preview-banner {
      background: #1E40AF; color: #fff; text-align: center;
      padding: 12px 24px; font-size: 14px; font-weight: 500;
    }
    .preview-banner strong { font-weight: 700; }

    /* RESPONSIVE */
    @media (max-width: 768px) {
      .nav-links { display: none; }
      .why-inner { grid-template-columns: 1fr; }
      .footer-top { flex-direction: column; }
    }
  </style>
</head>
<body>

  <!-- Preview Banner -->
  <div class="preview-banner">
    🎨 <strong>Sample Redesign Preview</strong> — This is what ${name}'s website could look like. Built by <strong>The Bounty Hunter</strong>.
  </div>

  <!-- Navigation -->
  <nav>
    <a href="#" class="nav-logo">${emoji} ${name}</a>
    <ul class="nav-links">
      <li><a href="#services">Services</a></li>
      <li><a href="#about">About</a></li>
      <li><a href="#testimonials">Reviews</a></li>
      <li><a href="#contact">Contact</a></li>
    </ul>
    <div style="display:flex;align-items:center;">
      <span class="nav-phone">📞 (555) 123-4567</span>
      <a href="#contact" class="nav-cta">Get a Free Quote</a>
    </div>
  </nav>

  <!-- Hero -->
  <section class="hero">
    <div class="hero-badge">⭐ Trusted ${industry} in Your Area</div>
    <h1>${tagline.replace('BUSINESS', `<span>${name}</span>`)}</h1>
    <p>Professional, reliable, and local. We've been serving homeowners and businesses since 2008 — and we stand behind every job we do.</p>
    <div class="hero-actions">
      <a href="#contact" class="btn-primary">Get a Free Quote →</a>
      <a href="tel:5551234567" class="btn-secondary">📞 Call Now</a>
    </div>
  </section>

  <!-- Trust Bar -->
  <div class="trust-bar">
    <div class="trust-item"><span class="trust-icon">🏆</span> Licensed & Insured</div>
    <div class="trust-item"><span class="trust-icon">⭐</span> 4.9/5 on Google (200+ reviews)</div>
    <div class="trust-item"><span class="trust-icon">⚡</span> Same-Day Service Available</div>
    <div class="trust-item"><span class="trust-icon">✅</span> Satisfaction Guaranteed</div>
    <div class="trust-item"><span class="trust-icon">📍</span> Locally Owned</div>
  </div>

  <!-- Services -->
  <div class="section" id="services">
    <p class="section-label">What We Do</p>
    <h2 class="section-title">Our Services</h2>
    <p class="section-sub">From routine maintenance to full installations, we handle it all with the care and expertise your home deserves.</p>
    <div class="services-grid">
      ${services.map(s => `
      <div class="service-card">
        <div class="service-icon">${s.icon}</div>
        <h3>${s.name}</h3>
        <p>${s.desc}</p>
      </div>`).join('')}
    </div>
  </div>

  <!-- Why Us -->
  <div class="why-section" id="about">
    <div class="why-inner">
      <div>
        <p class="section-label">Why Choose Us</p>
        <h2 class="section-title">We're Not Just Another ${industry} Company</h2>
        <p class="section-sub" style="margin-bottom:32px;">We're your neighbors. Our team has been serving this community for over 15 years.</p>
        <ul class="why-list">
          <li class="why-item">
            <div class="why-check">✓</div>
            <div>
              <h4>Upfront Pricing</h4>
              <p>No hidden fees. We give you a clear quote before any work begins.</p>
            </div>
          </li>
          <li class="why-item">
            <div class="why-check">✓</div>
            <div>
              <h4>Certified Technicians</h4>
              <p>All our staff are fully licensed, bonded, and background-checked.</p>
            </div>
          </li>
          <li class="why-item">
            <div class="why-check">✓</div>
            <div>
              <h4>Fast Response Time</h4>
              <p>We answer calls 7 days a week and offer same-day appointments.</p>
            </div>
          </li>
          <li class="why-item">
            <div class="why-check">✓</div>
            <div>
              <h4>Warranty on All Work</h4>
              <p>Every job comes with a 1-year workmanship guarantee.</p>
            </div>
          </li>
        </ul>
      </div>
      <div class="stat-box">
        <div class="stat"><div class="stat-number">15+</div><div class="stat-label">Years in Business</div></div>
        <div class="stat"><div class="stat-number">2,400+</div><div class="stat-label">Jobs Completed</div></div>
        <div class="stat"><div class="stat-number">4.9★</div><div class="stat-label">Average Rating</div></div>
        <div class="stat"><div class="stat-number">98%</div><div class="stat-label">Customer Satisfaction</div></div>
      </div>
    </div>
  </div>

  <!-- Testimonials -->
  <div class="section" id="testimonials">
    <p class="section-label">What Clients Say</p>
    <h2 class="section-title">Don't Just Take Our Word For It</h2>
    <p class="section-sub">Real reviews from real customers in your area.</p>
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
  </div>

  <!-- CTA -->
  <div class="cta-section" id="contact">
    <h2>Ready to Get Started?</h2>
    <p>Get your free quote today. No obligation, no pressure — just honest advice from people who know what they're doing.</p>
    <a href="tel:5551234567" class="btn-white">📞 Call (555) 123-4567</a>
    <p style="margin-top:20px;font-size:14px;opacity:0.8;">Or email us at <strong>hello@${domain}</strong> · We respond within 2 hours</p>
  </div>

  <!-- Footer -->
  <footer>
    <div class="footer-inner">
      <div class="footer-top">
        <div class="footer-brand">
          <div class="logo">${emoji} ${name}</div>
          <p>Serving the local community since 2008. Licensed, insured, and dedicated to quality work on every job.</p>
        </div>
        <div class="footer-col">
          <h4>Services</h4>
          <ul>
            ${services.slice(0, 3).map(s => `<li><a href="#">${s.name}</a></li>`).join('')}
            <li><a href="#">All Services →</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Company</h4>
          <ul>
            <li><a href="#">About Us</a></li>
            <li><a href="#">Our Team</a></li>
            <li><a href="#">Reviews</a></li>
            <li><a href="#">Contact</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Contact</h4>
          <ul>
            <li><a href="tel:5551234567">📞 (555) 123-4567</a></li>
            <li><a href="mailto:hello@${domain}">✉ hello@${domain}</a></li>
            <li><a href="#">📍 View on Map</a></li>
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
// Infer business context from domain/name to personalise the sample site
// ---------------------------------------------------------------------------

function inferBusinessContext(name, domain) {
  const text = (name + ' ' + domain).toLowerCase();

  if (/plumb|pipe|drain|sewer|water|leak/.test(text)) {
    return {
      primaryColor: '#1D4ED8', accentColor: '#3B82F6',
      emoji: '🔧', industry: 'Plumber',
      tagline: 'Reliable Plumbing Services From BUSINESS',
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

  // Generic local business fallback
  return {
    primaryColor: '#059669', accentColor: '#10B981',
    emoji: '🏢', industry: 'Local Business',
    tagline: 'Quality Service You Can Count On From BUSINESS',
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
