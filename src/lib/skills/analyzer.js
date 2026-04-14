/**
 * Skill 3 — Visual Analyzer
 *
 * Evaluates design quality from the HTML source.
 *
 * NOTE: For a production build, this would capture screenshots via a headless
 * browser (Puppeteer / Playwright) and send them to a vision model (Claude
 * Vision / GPT-4V). For the MVP we do a thorough HTML/CSS heuristic analysis
 * that approximates the same scoring without external dependencies.
 */

import * as cheerio from 'cheerio';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

/**
 * @param {string} resolvedUrl
 * @returns {Promise<object>} visual analysis result
 */
export async function analyze(resolvedUrl) {
  let html = '';
  try {
    const res = await fetch(resolvedUrl, {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(8_000),
    });
    html = await res.text();
  } catch {
    return fallbackResult('Site could not be loaded for visual analysis.');
  }

  const $ = cheerio.load(html);
  const allStyles = extractStyles($, html);

  // -----------------------------------------------------------------------
  // 1. Layout analysis
  // -----------------------------------------------------------------------
  const usesFlexbox = /display\s*:\s*flex/i.test(allStyles);
  const usesGrid = /display\s*:\s*grid/i.test(allStyles);
  const usesTable = !!$('table').length && $('table').length > 1;
  const hasFixedWidth = /width\s*:\s*960px|width\s*:\s*980px|width\s*:\s*1024px|width\s*:\s*1000px/i.test(allStyles);
  const usesBootstrap = !!($('[class*="col-md"]').length || $('[class*="col-lg"]').length || $('[class*="container-fluid"]').length);
  const usesTailwind = !!($('[class*="flex"]').length || $('[class*="grid"]').length || $('[class*="sm:"]').length || $('[class*="md:"]').length);

  let layoutAssessment;
  let layoutScore = 0;
  if (usesGrid || usesTailwind) {
    layoutAssessment = 'Modern CSS Grid or utility-first layout detected.';
    layoutScore = 3;
  } else if (usesFlexbox || usesBootstrap) {
    layoutAssessment = 'Flexbox or Bootstrap grid layout.';
    layoutScore = 2;
  } else if (usesTable && !usesFlexbox) {
    layoutAssessment = 'Table-based layout detected — common in pre-2010 sites.';
    layoutScore = 0;
  } else if (hasFixedWidth) {
    layoutAssessment = 'Fixed-width layout (960/980px) without responsive adaptation.';
    layoutScore = 1;
  } else {
    layoutAssessment = 'Standard block layout, no modern grid/flex detected.';
    layoutScore = 1;
  }

  // -----------------------------------------------------------------------
  // 2. Typography
  // -----------------------------------------------------------------------
  const modernFonts = ['inter', 'roboto', 'open sans', 'lato', 'montserrat', 'poppins', 'nunito', 'raleway', 'playfair', 'source sans', 'dm sans', 'work sans'];
  const systemFonts = ['arial', 'helvetica', 'verdana', 'tahoma', 'georgia'];
  const outdatedFonts = ['times new roman', 'times', 'courier', 'comic sans'];

  const fontFamilies = (allStyles.match(/font-family\s*:\s*([^;}"]+)/gi) || []).join(' ').toLowerCase();
  const googleFonts = !!($('link[href*="fonts.googleapis"]').length || html.includes('fonts.googleapis'));

  let typographyAssessment;
  let typographyScore = 0;
  if (googleFonts || modernFonts.some(f => fontFamilies.includes(f))) {
    typographyAssessment = 'Modern web fonts detected (Google Fonts or similar).';
    typographyScore = 2;
  } else if (systemFonts.some(f => fontFamilies.includes(f))) {
    typographyAssessment = 'System fonts only (Arial, Helvetica). Functional but generic.';
    typographyScore = 1;
  } else if (outdatedFonts.some(f => fontFamilies.includes(f))) {
    typographyAssessment = 'Outdated fonts (Times New Roman, Courier). Suggests an older site.';
    typographyScore = 0;
  } else {
    typographyAssessment = 'Default browser fonts.';
    typographyScore = 1;
  }

  // -----------------------------------------------------------------------
  // 3. Color scheme
  // -----------------------------------------------------------------------
  const colorDeclarations = allStyles.match(/(?:color|background(?:-color)?)\s*:\s*([^;}"]+)/gi) || [];
  const uniqueColors = new Set(colorDeclarations.map(c => c.replace(/.*:\s*/, '').trim().toLowerCase()));
  const hasCSSVariables = /--[a-zA-Z]/.test(allStyles);

  let colorAssessment;
  let colorScore = 0;
  if (hasCSSVariables && uniqueColors.size > 3) {
    colorAssessment = 'CSS custom properties used — suggests intentional design system.';
    colorScore = 2;
  } else if (uniqueColors.size >= 3 && uniqueColors.size <= 15) {
    colorAssessment = 'Moderate color palette — appears intentional.';
    colorScore = 1;
  } else if (uniqueColors.size > 15) {
    colorAssessment = 'Many different colors used — may lack a consistent palette.';
    colorScore = 0;
  } else {
    colorAssessment = 'Minimal color usage.';
    colorScore = 1;
  }

  // -----------------------------------------------------------------------
  // 4. Visual hierarchy
  // -----------------------------------------------------------------------
  const headings = $('h1, h2, h3, h4').length;
  const sections = $('section, [class*="section"], [class*="hero"], [class*="banner"]').length;
  const hasHero = !!($('[class*="hero"], [class*="banner"], [class*="jumbotron"]').length);

  let hierarchyAssessment;
  let hierarchyScore = 0;
  if (headings >= 3 && sections >= 2 && hasHero) {
    hierarchyAssessment = 'Clear visual hierarchy with hero section, headings, and structured content.';
    hierarchyScore = 2;
  } else if (headings >= 2 || sections >= 1) {
    hierarchyAssessment = 'Some structure with headings and sections.';
    hierarchyScore = 1;
  } else {
    hierarchyAssessment = 'Flat structure — limited use of headings or content sections.';
    hierarchyScore = 0;
  }

  // -----------------------------------------------------------------------
  // 5. Mobile responsiveness (HTML-based check)
  // -----------------------------------------------------------------------
  const hasViewport = !!$('meta[name="viewport"]').length;
  const hasMediaQueries = /@media\s*\(/.test(allStyles) || /@media\s*screen/.test(allStyles);
  const hasResponsiveClasses = !!($('[class*="sm:"]').length || $('[class*="md:"]').length || $('[class*="lg:"]').length || $('[class*="col-sm"]').length || $('[class*="col-md"]').length);

  let mobileAssessment;
  let mobileScore = 0;
  if (hasViewport && (hasMediaQueries || hasResponsiveClasses)) {
    mobileAssessment = 'Viewport meta tag and responsive CSS detected.';
    mobileScore = 2;
  } else if (hasViewport) {
    mobileAssessment = 'Viewport tag present but limited responsive CSS.';
    mobileScore = 1;
  } else {
    mobileAssessment = 'No viewport meta tag — site will not adapt to mobile screens.';
    mobileScore = 0;
  }

  // -----------------------------------------------------------------------
  // Overall score (1–10)
  // -----------------------------------------------------------------------
  // Layout(0-3) + Typography(0-2) + Color(0-2) + Hierarchy(0-2) + Mobile(0-2) = max 11
  const rawScore = layoutScore + typographyScore + colorScore + hierarchyScore + mobileScore;
  // Map 0–11 → 1–10
  const overallScore = Math.max(1, Math.min(10, Math.round((rawScore / 11) * 9) + 1));

  // Summary
  let summary;
  if (overallScore >= 8) {
    summary = 'Modern, well-designed site with responsive layout and professional typography.';
  } else if (overallScore >= 6) {
    summary = 'Decent design with some modern elements, but room for improvement.';
  } else if (overallScore >= 4) {
    summary = 'Outdated design elements present. Site would benefit from a redesign.';
  } else {
    summary = 'Significantly outdated design that undermines credibility. Major redesign needed.';
  }

  return {
    desktop_screenshot_path: null,
    mobile_screenshot_path: null,
    visual_analysis: {
      layout: layoutAssessment,
      typography: typographyAssessment,
      color_scheme: colorAssessment,
      visual_hierarchy: hierarchyAssessment,
      mobile_responsive: mobileAssessment,
      overall_score: overallScore,
      summary,
    },
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function extractStyles($, html) {
  let styles = '';
  $('style').each((_i, el) => {
    styles += $(el).html() + ' ';
  });
  // Inline styles
  $('[style]').each((_i, el) => {
    styles += $(el).attr('style') + ' ';
  });
  // Also check for framework indicators in class names
  const classNames = [];
  $('[class]').each((_i, el) => {
    classNames.push($(el).attr('class'));
  });
  styles += classNames.join(' ');
  return styles;
}

function fallbackResult(reason) {
  return {
    desktop_screenshot_path: null,
    mobile_screenshot_path: null,
    visual_analysis: {
      layout: reason,
      typography: 'Unable to analyze.',
      color_scheme: 'Unable to analyze.',
      visual_hierarchy: 'Unable to analyze.',
      mobile_responsive: 'Unable to analyze.',
      overall_score: 1,
      summary: reason,
    },
  };
}
