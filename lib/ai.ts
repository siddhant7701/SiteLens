// AI recommendation layer. Uses OpenAI when OPENAI_API_KEY is set, otherwise
// falls back to a deterministic heuristic generator so the product works offline
// and at zero API cost.
import type { CrawlReport, AiReport, Severity } from './types';

export async function generateAi(report: CrawlReport): Promise<AiReport> {
  const key = process.env.OPENAI_API_KEY;
  if (key) {
    try {
      return await generateWithOpenAi(report, key);
    } catch {
      // Fall through to heuristic on any API failure.
    }
  }
  return heuristic(report);
}

async function generateWithOpenAi(report: CrawlReport, key: string): Promise<AiReport> {
  const facts = compactFacts(report);
  const prompt = `You are a senior digital-agency strategist. Analyse this website audit JSON and produce a JSON object with keys: summary (string, 3 sentences), highlights (string[5]), recommendations (array of {area, priority, title, detail}), cro (string[5]), proposal (string, a client-ready proposal paragraph), pitch (string, a persuasive agency pitch), growth (string[5]). Priorities must be one of critical|high|medium|low|info. Audit:\n${JSON.stringify(facts)}`;

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      temperature: 0.4,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}`);
  const data = await res.json();
  const parsed = JSON.parse(data.choices[0].message.content);
  return { generatedBy: 'openai', ...normalize(parsed) };
}

function compactFacts(report: CrawlReport) {
  const bySeverity = (s: Severity) => report.issues.filter((i) => i.severity === s).length;
  return {
    domain: report.domain,
    scores: report.scores,
    stats: report.stats,
    isShopify: report.shopify.isShopify,
    shopifyApps: report.shopify.apps,
    technologies: report.technologies.slice(0, 25).map((t) => t.name),
    security: { grade: report.security.grade, https: report.security.https, csp: report.security.csp },
    issueCounts: { critical: bySeverity('critical'), high: bySeverity('high'), medium: bySeverity('medium') },
    topIssues: report.issues.slice(0, 15).map((i) => ({ severity: i.severity, title: i.title })),
  };
}

function normalize(parsed: Record<string, unknown>): Omit<AiReport, 'generatedBy'> {
  return {
    summary: String(parsed.summary || ''),
    highlights: arr(parsed.highlights),
    recommendations: (Array.isArray(parsed.recommendations) ? parsed.recommendations : []).map((r: Record<string, unknown>) => ({
      area: String(r.area || 'General'),
      priority: (r.priority as Severity) || 'medium',
      title: String(r.title || ''),
      detail: String(r.detail || ''),
    })),
    cro: arr(parsed.cro),
    proposal: String(parsed.proposal || ''),
    pitch: String(parsed.pitch || ''),
    growth: arr(parsed.growth),
  };
}

function arr(v: unknown): string[] {
  return Array.isArray(v) ? v.map(String) : [];
}

// ---------- Heuristic generator (no API needed) ----------
function heuristic(report: CrawlReport): AiReport {
  const s = report.scores;
  const st = report.stats;
  const domain = report.domain;
  const critical = report.issues.filter((i) => i.severity === 'critical').length;
  const high = report.issues.filter((i) => i.severity === 'high').length;

  const recommendations: AiReport['recommendations'] = [];
  if (st.missingTitles > 0 || st.missingDescriptions > 0) {
    recommendations.push({ area: 'SEO', priority: 'high', title: 'Fix missing metadata', detail: `${st.missingTitles} pages lack titles and ${st.missingDescriptions} lack meta descriptions. Unique metadata directly improves click-through from search.` });
  }
  if (st.duplicateTitles > 0) {
    recommendations.push({ area: 'SEO', priority: 'medium', title: 'Eliminate duplicate titles', detail: `${st.duplicateTitles} pages share titles, diluting keyword relevance. Make each title unique.` });
  }
  if (st.imagesMissingAlt > 0) {
    recommendations.push({ area: 'Accessibility', priority: 'medium', title: 'Add alt text to images', detail: `${st.imagesMissingAlt} images are missing alt text, hurting accessibility and image search visibility.` });
  }
  if (!report.security.https || !report.security.csp) {
    recommendations.push({ area: 'Security', priority: report.security.https ? 'medium' : 'critical', title: 'Harden security headers', detail: `Security grade is ${report.security.grade}. ${!report.security.https ? 'Force HTTPS. ' : ''}${!report.security.csp ? 'Add a Content-Security-Policy. ' : ''}Add HSTS and X-Content-Type-Options.` });
  }
  if (s.performance < 75) {
    recommendations.push({ area: 'Performance', priority: 'high', title: 'Improve page performance', detail: `Average performance score is ${s.performance}. Defer non-critical scripts, lazy-load images, and serve next-gen image formats.` });
  }
  if (st.brokenLinks > 0) {
    recommendations.push({ area: 'Links', priority: 'high', title: 'Repair broken links', detail: `${st.brokenLinks} broken links were found, which waste crawl budget and frustrate users.` });
  }
  if (report.shopify.isShopify) {
    for (const o of report.shopify.observations) {
      recommendations.push({ area: 'Shopify / CRO', priority: o.severity, title: o.title, detail: o.detail });
    }
  }

  const cro: string[] = report.shopify.isShopify
    ? [
        'Add urgency and social proof above the fold on product pages (low-stock counters, recent-purchase notifications).',
        'Surface customer reviews with star ratings on collection and product pages.',
        'Offer a post-purchase upsell to lift average order value.',
        'Add a sticky add-to-cart bar on mobile product pages.',
        'Streamline the cart with trust badges and clear shipping/return messaging.',
      ]
    : [
        'Add a single, prominent primary call-to-action above the fold.',
        'Introduce trust signals (testimonials, logos, guarantees) near conversion points.',
        'Reduce form fields to the minimum required and add inline validation.',
        'Use benefit-driven headlines instead of feature lists.',
        'A/B test CTA copy and placement on the highest-traffic pages.',
      ];

  const growth = [
    `Target a content cluster around ${domain.split('.')[0]}'s core offering to grow organic traffic.`,
    `Capture demand with retargeting — ${report.technologies.some((t) => /pixel|ads/i.test(t.name)) ? 'pixels are present; expand audiences and lookalikes' : 'no advertising pixels detected, a quick win to install'}.`,
    'Build an email capture flow with a lead magnet to monetise existing traffic.',
    'Improve internal linking to push authority to money pages and reduce orphan pages.',
    'Add structured data sitewide to win rich results and increase SERP real estate.',
  ];

  const summary = `${domain} scored ${s.overall}/100 overall across ${st.totalPages} crawled pages (SEO ${s.seo}, performance ${s.performance}, accessibility ${s.accessibility}, security ${report.security.grade}). ${critical + high > 0 ? `There are ${critical} critical and ${high} high-priority issues to address.` : 'No critical issues were detected — the focus is incremental optimisation.'} ${report.shopify.isShopify ? 'The site runs on Shopify, so conversion-rate optimisation and app strategy are high-leverage levers.' : 'The site is a strong candidate for SEO and conversion improvements.'}`;

  const highlights = [
    `${st.totalPages} pages crawled, ${st.totalLinks} links and ${st.totalImages} images analysed.`,
    `${report.technologies.length} technologies detected${report.shopify.isShopify ? ' (Shopify storefront)' : ''}.`,
    `Security grade ${report.security.grade}; ${report.security.https ? 'HTTPS enabled' : 'HTTPS missing'}.`,
    `${st.imagesMissingAlt} images missing alt text; ${st.brokenLinks} broken links.`,
    `${report.issues.length} total issues — ${critical} critical, ${high} high.`,
  ];

  const proposal = `Following a deep audit of ${domain}, we have identified clear opportunities to improve search visibility, performance, and conversion. The site currently scores ${s.overall}/100. Our engagement would prioritise ${recommendations.slice(0, 3).map((r) => r.title.toLowerCase()).join(', ')} in the first 30 days, followed by an ongoing optimisation programme covering technical SEO, Core Web Vitals, and ${report.shopify.isShopify ? 'Shopify conversion-rate optimisation' : 'content and lead-generation'}. Based on the ${report.issues.length} issues surfaced, we project measurable gains in organic traffic and conversion within one quarter.`;

  const pitch = `Your website is leaving growth on the table. Our audit of ${domain} surfaced ${report.issues.length} issues — including ${critical} critical and ${high} high-priority items — that are quietly costing you traffic and sales. We don't just hand you a report: we fix the ${recommendations[0]?.title.toLowerCase() || 'highest-impact issues'} first, then build a compounding optimisation engine around SEO, speed, and conversion. Let's turn ${s.overall}/100 into a market-leading ${Math.min(100, s.overall + 25)}+.`;

  return {
    generatedBy: 'heuristic',
    summary,
    highlights,
    recommendations: recommendations.slice(0, 10),
    cro,
    proposal,
    pitch,
    growth,
  };
}
