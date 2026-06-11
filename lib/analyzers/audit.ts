// Per-page SEO / performance / accessibility / security scoring & issues.
import type { CheerioAPI } from 'cheerio';
import type { PageRecord, Issue, Severity } from '../types';

let issueSeq = 0;
function mk(
  category: Issue['category'],
  severity: Severity,
  title: string,
  detail: string,
  url: string,
  recommendation?: string,
): Issue {
  return { id: `i${++issueSeq}`, category, severity, title, detail, url, recommendation };
}

export function auditPage(page: PageRecord, $: CheerioAPI): void {
  const issues: Issue[] = [];
  const m = page.meta;

  // ---------- SEO ----------
  let seo = 100;
  if (!m.title) {
    issues.push(mk('seo', 'high', 'Missing <title>', 'This page has no title tag.', page.url, 'Add a unique, descriptive <title> of 50–60 characters.'));
    seo -= 25;
  } else if (m.titleLength < 30) {
    issues.push(mk('seo', 'low', 'Title too short', `Title is ${m.titleLength} characters.`, page.url, 'Aim for 50–60 characters to maximise SERP real estate.'));
    seo -= 6;
  } else if (m.titleLength > 65) {
    issues.push(mk('seo', 'low', 'Title too long', `Title is ${m.titleLength} characters and may be truncated in search results.`, page.url, 'Keep titles under ~60 characters.'));
    seo -= 4;
  }

  if (!m.description) {
    issues.push(mk('seo', 'medium', 'Missing meta description', 'No meta description found.', page.url, 'Write a compelling 140–160 character description.'));
    seo -= 12;
  } else if (m.descriptionLength < 70) {
    issues.push(mk('seo', 'low', 'Meta description too short', `Description is ${m.descriptionLength} characters.`, page.url, 'Expand to 140–160 characters.'));
    seo -= 4;
  } else if (m.descriptionLength > 165) {
    issues.push(mk('seo', 'low', 'Meta description too long', `Description is ${m.descriptionLength} characters and may be truncated.`, page.url));
    seo -= 2;
  }

  if (m.h1.length === 0) {
    issues.push(mk('seo', 'medium', 'Missing H1', 'No H1 heading was found on the page.', page.url, 'Add exactly one descriptive H1.'));
    seo -= 10;
  } else if (m.h1.length > 1) {
    issues.push(mk('seo', 'low', 'Multiple H1 tags', `Found ${m.h1.length} H1 tags.`, page.url, 'Use a single H1 per page for clear hierarchy.'));
    seo -= 4;
  }

  if (!m.canonical) {
    issues.push(mk('seo', 'low', 'No canonical tag', 'Missing rel=canonical link.', page.url, 'Add a canonical URL to avoid duplicate-content dilution.'));
    seo -= 5;
  }

  if (Object.keys(m.ogTags).length === 0) {
    issues.push(mk('metadata', 'low', 'No Open Graph tags', 'Missing og: tags affect link previews on social.', page.url, 'Add og:title, og:description, og:image, og:url.'));
    seo -= 4;
  }
  if (Object.keys(m.twitterTags).length === 0) {
    issues.push(mk('metadata', 'info', 'No Twitter Card tags', 'Missing twitter: tags.', page.url, 'Add twitter:card and related tags for rich X/Twitter previews.'));
  }

  if (m.wordCount < 200 && page.category !== 'cart') {
    issues.push(mk('seo', 'medium', 'Thin content', `Only ~${m.wordCount} words of content.`, page.url, 'Add substantive, unique content (aim for 300+ words on key pages).'));
    seo -= 8;
  }

  if (m.robotsMeta && /noindex/i.test(m.robotsMeta)) {
    issues.push(mk('seo', 'info', 'Page is noindex', 'This page is set to noindex and will not appear in search.', page.url, 'Confirm this is intentional.'));
  }

  // Schema
  if (page.schemas.length === 0) {
    issues.push(mk('schema', 'low', 'No structured data', 'No JSON-LD / microdata schema found.', page.url, 'Add relevant schema (Product, Article, BreadcrumbList, Organization).'));
    seo -= 4;
  }
  const invalidSchema = page.schemas.find((s) => !s.valid);
  if (invalidSchema) {
    issues.push(mk('schema', 'medium', 'Invalid structured data', 'A JSON-LD block failed to parse.', page.url, 'Validate with the Rich Results Test and fix the JSON syntax.'));
    seo -= 5;
  }

  // ---------- Images / Accessibility ----------
  let a11y = 100;
  const imgsNoAlt = page.images.filter((i) => i.alt === null || i.alt.trim() === '');
  if (imgsNoAlt.length > 0) {
    issues.push(mk('images', imgsNoAlt.length > 5 ? 'medium' : 'low', 'Images missing alt text', `${imgsNoAlt.length} of ${page.images.length} images lack alt text.`, page.url, 'Add descriptive alt attributes for accessibility and image SEO.'));
    a11y -= Math.min(30, imgsNoAlt.length * 3);
  }
  if (!m.lang) {
    issues.push(mk('accessibility', 'medium', 'Missing lang attribute', 'The <html> element has no lang attribute.', page.url, 'Add lang="en" (or appropriate) to <html>.'));
    a11y -= 10;
  }
  if (!m.viewport) {
    issues.push(mk('accessibility', 'high', 'No viewport meta', 'Missing responsive viewport meta tag.', page.url, 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.'));
    a11y -= 15;
  }
  // Buttons/links without discernible text
  const emptyLinks = $('a[href]').filter((_, el) => {
    const $el = $(el);
    return $el.text().trim() === '' && !$el.attr('aria-label') && $el.find('img[alt]').length === 0;
  }).length;
  if (emptyLinks > 0) {
    issues.push(mk('accessibility', 'low', 'Links without discernible text', `${emptyLinks} link(s) have no text or aria-label.`, page.url, 'Provide visible text or an aria-label for each link.'));
    a11y -= Math.min(15, emptyLinks * 2);
  }

  // ---------- Performance (heuristic from payload) ----------
  let perf = 100;
  const sizeKb = Math.round(page.bytes / 1024);
  if (sizeKb > 1500) {
    issues.push(mk('performance', 'high', 'Very large HTML payload', `HTML document is ~${sizeKb} KB.`, page.url, 'Reduce DOM size and inline payloads; lazy-load below-the-fold content.'));
    perf -= 18;
  } else if (sizeKb > 600) {
    issues.push(mk('performance', 'medium', 'Large HTML payload', `HTML document is ~${sizeKb} KB.`, page.url));
    perf -= 8;
  }
  const renderBlocking = page.scripts.filter((s) => s.src && !s.async && !s.defer).length;
  if (renderBlocking > 3) {
    issues.push(mk('performance', 'medium', 'Render-blocking scripts', `${renderBlocking} external scripts load without async/defer.`, page.url, 'Add defer/async or move scripts to the end of <body>.'));
    perf -= Math.min(20, renderBlocking * 2);
  }
  const blockingCss = page.stylesheets.length;
  if (blockingCss > 6) {
    issues.push(mk('performance', 'low', 'Many stylesheets', `${blockingCss} stylesheets requested.`, page.url, 'Bundle and minify CSS; inline critical CSS.'));
    perf -= 5;
  }
  const noLazy = page.images.filter((i) => i.loading !== 'lazy').length;
  if (page.images.length > 8 && noLazy > page.images.length / 2) {
    issues.push(mk('performance', 'low', 'Images not lazy-loaded', `${noLazy} images do not use loading="lazy".`, page.url, 'Add loading="lazy" to below-the-fold images.'));
    perf -= 6;
  }
  const legacyImgs = page.images.filter((i) => i.format === 'jpg' || i.format === 'png').length;
  if (legacyImgs > 5) {
    issues.push(mk('images', 'low', 'Legacy image formats', `${legacyImgs} images use JPG/PNG instead of WebP/AVIF.`, page.url, 'Serve next-gen formats (WebP/AVIF) to cut image weight.'));
    perf -= 4;
  }
  if (page.loadMs > 2500) {
    issues.push(mk('performance', 'medium', 'Slow server response', `Document took ${page.loadMs} ms to fetch.`, page.url, 'Improve TTFB with caching/CDN and server optimisation.'));
    perf -= 10;
  }

  // ---------- Security (page-level) ----------
  let security = 100;
  if (page.url.startsWith('http://')) {
    issues.push(mk('security', 'high', 'Page served over HTTP', 'This page is not served over HTTPS.', page.url, 'Force HTTPS with a redirect and HSTS.'));
    security -= 30;
  }

  page.issues = issues;
  page.score = {
    seo: clamp(seo),
    perf: clamp(perf),
    a11y: clamp(a11y),
    security: clamp(security),
  };
}

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}
