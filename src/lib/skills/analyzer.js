/**
 * Skill 3 — Visual Analyzer
 *
 * Scores a website's visual design quality.
 *
 * Primary path:  Claude Vision (claude-haiku-4-5) — takes a real Playwright
 *                screenshot and sends it to the model. Chosen because design
 *                quality is a visual judgment that HTML/CSS heuristics can only
 *                approximate. Vision gives accurate, human-like assessments.
 *                Haiku is used because the task is perceptual, not reasoning-
 *                heavy — a cheap model sees the same screenshot as an expensive one.
 *
 * Fallback path: HTML/CSS heuristic analysis — used when ANTHROPIC_API_KEY
 *                is not set or if the vision call fails (Playwright not available,
 *                network error, etc.). Covers layout, typography, color, hierarchy,
 *                and mobile responsiveness from the DOM.
 */

import * as cheerio from 'cheerio';
import Anthropic from '@anthropic-ai/sdk';
import { takeScreenshot } from './screenshotter.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

let _client = null;

function getClient() {
  if (!_client && process.env.ANTHROPIC_API_KEY) {
    _client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return _client;
}

/**
 * @param {string} resolvedUrl
 * @returns {Promise<object>} visual analysis result
 */
export async function analyze(resolvedUrl) {
  const client = getClient();

  if (client) {
    try {
      return await analyzeWithVision(client, resolvedUrl);
    } catch (err) {
      console.warn('[analyzer] Vision analysis failed, using heuristics:', err.message);
    }
  }

  return analyzeWithHeuristics(resolvedUrl);
}

// ---------------------------------------------------------------------------
// Primary path — Claude Vision
// ---------------------------------------------------------------------------

async function analyzeWithVision(client, resolvedUrl) {
  const screenshotBase64 = await takeScreenshot(resolvedUrl);

  const response = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 600,
    messages: [{
      role: 'user',
      content: [
        {
          type: 'image',
          source: {
            type: 'base64',
            media_type: 'image/jpeg',
            data: screenshotBase64,
          },
        },
        {
          type: 'text',
          text: `You are scoring a website's visual design quality for an automated audit tool.

Analyze this screenshot and return a JSON object with EXACTLY these fields:
{
  "layout": "one sentence — is the layout modern, clean, table-based, cluttered?",
  "typography": "one sentence — font choices, readability, hierarchy",
  "color_scheme": "one sentence — color palette, consistency, professionalism",
  "visual_hierarchy": "one sentence — does content flow clearly? hero, sections, CTAs?",
  "mobile_responsive": "cannot fully assess from desktop screenshot — checked separately via HTML",
  "overall_score": <integer 1 to 10>,
  "summary": "one sentence overall verdict"
}

Scoring guide for overall_score:
8–10: Modern, clean, professional — clearly designed recently
5–7: Functional but dated, generic templates, or inconsistent elements
3–4: Clearly outdated — old fonts, poor spacing, no visual hierarchy
1–2: Broken layout, severely outdated, or barely designed at all

Return ONLY the JSON object. No markdown. No explanation.`,
        },
      ],
    }],
  });

  const raw = response.content[0]?.text?.trim();
  if (!raw) throw new Error('Empty vision response');

  // Strip potential markdown code fences
  const jsonStr = raw.replace(/^```json?\s*/i, '').replace(/\s*```$/, '').trim();
  const parsed = JSON.parse(jsonStr);

  // Validate required fields
  const required = ['layout', 'typography', 'color_scheme', 'visual_hierarchy', 'overall_score', 'summary'];
  for (const field of required) {
    if (parsed[field] === undefined) throw new Error(`Missing field: ${field}`);
  }

  const score = Math.max(1, Math.min(10, parseInt(parsed.overall_score, 10)));

  return {
    desktop_screenshot_path: null,
    mobile_screenshot_path: null,
    used_vision_model: true,
    visual_analysis: {
      layout: parsed.layout,
      typography: parsed.typography,
      color_scheme: parsed.color_scheme,
      visual_hierarchy: parsed.visual_hierarchy,
      mobile_responsive: parsed.mobile_responsive || 'Checked separately via HTML viewport tag.',
      overall_score: score,
      summary: parsed.summary,
    },
  };
}

// ---------------------------------------------------------------------------
// Fallback path — HTML/CSS heuristic analysis
// ---------------------------------------------------------------------------

async function analyzeWithHeuristics(resolvedUrl) {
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

  // 1. Layout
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

  // 2. Typography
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

  // 3. Color scheme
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

  // 4. Visual hierarchy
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

  // 5. Mobile responsiveness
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

  // Map layout(0-3) + typography(0-2) + color(0-2) + hierarchy(0-2) + mobile(0-2) → 1-10
  const rawScore = layoutScore + typographyScore + colorScore + hierarchyScore + mobileScore;
  const overallScore = Math.max(1, Math.min(10, Math.round((rawScore / 11) * 9) + 1));

  let summary;
  if (overallScore >= 8) summary = 'Modern, well-designed site with responsive layout and professional typography.';
  else if (overallScore >= 6) summary = 'Decent design with some modern elements, but room for improvement.';
  else if (overallScore >= 4) summary = 'Outdated design elements present. Site would benefit from a redesign.';
  else summary = 'Significantly outdated design that undermines credibility. Major redesign needed.';

  return {
    desktop_screenshot_path: null,
    mobile_screenshot_path: null,
    used_vision_model: false,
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
  $('style').each((_i, el) => { styles += $(el).html() + ' '; });
  $('[style]').each((_i, el) => { styles += $(el).attr('style') + ' '; });
  const classNames = [];
  $('[class]').each((_i, el) => { classNames.push($(el).attr('class')); });
  styles += classNames.join(' ');
  return styles;
}

function fallbackResult(reason) {
  return {
    desktop_screenshot_path: null,
    mobile_screenshot_path: null,
    used_vision_model: false,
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
