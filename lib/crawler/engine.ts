import * as cheerio from 'cheerio';
import { fetchPage, checkStatus } from './fetcher';
import { fetchRobots, fetchSitemap, isAllowed } from './robots';
import {
  extractLinks,
  extractImages,
  extractScripts,
  extractStylesheets,
  categorizeUrl,
  priorityFor,
  sameHost,
  safePath,
  resolve,
} from '../analyzers/links';
import { extractMeta } from '../analyzers/metadata';
import { extractSchemas } from '../analyzers/schema';
import { detectTechnologies, detectPixels } from '../analyzers/tech';
import { analyzeSecurity } from '../analyzers/security';
import { detectShopifyOnPage, finalizeShopify, emptyShopify } from '../analyzers/shopify';
import { extractContacts, finalizeContacts } from '../analyzers/contacts';
import { auditPage } from '../analyzers/audit';
import type {
  CrawlConfig,
  CrawlReport,
  PageRecord,
  Technology,
  ContactInfo,
  Issue,
} from '../types';

interface QueueItem {
  url: string;
  depth: number;
  priority: number;
}

export type ReportListener = (report: CrawlReport) => void;

export async function runCrawl(
  report: CrawlReport,
  onUpdate: ReportListener,
): Promise<CrawlReport> {
  const { config } = report;
  const origin = new URL(config.startUrl).origin;
  const host = new URL(config.startUrl).host;
  const startTime = Date.now();

  const log = (msg: string) => {
    report.progress.log.push({ ts: new Date().toISOString(), msg });
    if (report.progress.log.length > 200) report.progress.log.shift();
  };
  const tick = () => {
    report.progress.elapsedMs = Date.now() - startTime;
    onUpdate(report);
  };

  // ---- Phase 1: robots.txt + sitemap discovery ----
  report.progress.phase = 'discovering';
  log('Fetching robots.txt…');
  tick();
  const robots = config.respectRobots
    ? await fetchRobots(origin)
    : { found: false, content: null, sitemaps: [], disallow: [] };
  report.robots = robots;
  if (robots.found) log(`robots.txt found — ${robots.disallow.length} disallow rules, ${robots.sitemaps.length} sitemap(s).`);

  log('Looking for sitemap…');
  tick();
  const sitemap = await fetchSitemap(origin, robots.sitemaps);
  report.sitemap = { found: sitemap.found, url: sitemap.url, urlCount: sitemap.urls.length };
  if (sitemap.found) log(`Sitemap found with ${sitemap.urls.length} URLs.`);

  // ---- Build the priority queue ----
  const queue: QueueItem[] = [];
  const enqueued = new Set<string>();
  const enqueue = (url: string, depth: number) => {
    const clean = url.replace(/#.*$/, '').replace(/\/$/, '') || url;
    const normalized = clean;
    if (enqueued.has(normalized)) return;
    if (depth > config.maxDepth) return;
    if (!sameHost(url, host)) return;
    if (config.respectRobots && !isAllowed(safePath(url), robots.disallow)) return;
    if (/\.(pdf|zip|jpg|jpeg|png|gif|webp|svg|mp4|mp3|css|js|ico|woff2?|ttf|xml|json)(\?|$)/i.test(url)) return;
    enqueued.add(normalized);
    queue.push({ url, depth, priority: priorityFor(url, depth) });
  };

  enqueue(config.startUrl, 0);
  // Seed from sitemap (depth 1) so important pages are discovered even if unlinked.
  for (const u of sitemap.urls.slice(0, config.maxPages)) enqueue(u, 1);

  // ---- Phase 2: crawl loop with concurrency ----
  report.progress.phase = 'crawling';
  const accContacts: ContactInfo = { emails: [], phones: [], addresses: [], socials: [] };
  const techMap = new Map<string, Technology>();
  const shopify = emptyShopify();
  let homeSecurity: ReturnType<typeof analyzeSecurity> | null = null;

  const crawlOne = async (item: QueueItem): Promise<void> => {
    report.progress.currentUrl = item.url;
    const res = await fetchPage(item.url);
    report.progress.crawled++;

    const page: PageRecord = {
      url: res.finalUrl,
      path: safePath(res.finalUrl),
      depth: item.depth,
      status: res.status,
      statusText: res.statusText,
      contentType: res.contentType,
      fetchedAt: new Date().toISOString(),
      loadMs: res.loadMs,
      bytes: res.bytes,
      redirectChain: res.redirectChain,
      meta: emptyMeta(),
      links: [],
      images: [],
      scripts: [],
      stylesheets: [],
      schemas: [],
      pixels: [],
      technologies: [],
      category: categorizeUrl(res.finalUrl),
      issues: [],
      score: { seo: 0, perf: 0, a11y: 0, security: 0 },
      error: res.error,
    };

    if (res.status === 0 || res.error) {
      report.progress.failed++;
      page.error = res.error || 'Fetch failed';
      report.pages.push(page);
      return;
    }

    if (/text\/html|application\/xhtml/i.test(res.contentType) && res.body) {
      const $ = cheerio.load(res.body);
      page.meta = extractMeta($);
      page.links = extractLinks($, res.finalUrl, host);
      page.images = extractImages($, res.finalUrl);
      page.scripts = extractScripts($, res.finalUrl);
      page.stylesheets = extractStylesheets($, res.finalUrl);
      page.schemas = extractSchemas($);
      page.pixels = detectPixels(res.body);

      // Technologies (accumulate across the site).
      const techs = detectTechnologies($, res.body, res.headers, res.setCookies);
      page.technologies = techs.map((t) => t.name);
      for (const t of techs) {
        const existing = techMap.get(t.name);
        if (!existing || existing.confidence < t.confidence) techMap.set(t.name, t);
      }

      // Shopify + contacts accumulate.
      detectShopifyOnPage($, res.body, shopify);
      extractContacts($, res.body, accContacts);

      // Security from the homepage (most representative).
      if (page.category === 'home' || !homeSecurity) {
        homeSecurity = analyzeSecurity(res.finalUrl, res.headers, res.setCookies, res.body);
      }

      auditPage(page, $);

      // Enqueue freshly discovered internal links.
      for (const link of page.links) {
        if (!link.external) enqueue(link.href, item.depth + 1);
      }
      report.progress.discovered = enqueued.size;
    }

    report.pages.push(page);
  };

  // Concurrency-controlled draining of the priority queue.
  let active = 0;
  const concurrency = Math.max(1, Math.min(config.concurrency, 12));
  await new Promise<void>((done) => {
    const pump = () => {
      if (report.pages.length >= config.maxPages && active === 0) return done();
      while (active < concurrency && queue.length > 0 && report.pages.length + active < config.maxPages) {
        queue.sort((a, b) => b.priority - a.priority);
        const item = queue.shift()!;
        active++;
        report.progress.queued = queue.length;
        crawlOne(item)
          .catch(() => {
            report.progress.failed++;
          })
          .finally(() => {
            active--;
            if (report.progress.crawled % 3 === 0) tick();
            pump();
          });
      }
      if (queue.length === 0 && active === 0) return done();
    };
    pump();
  });

  // ---- Phase 3: analysis / aggregation ----
  report.progress.phase = 'analyzing';
  report.progress.currentUrl = null;
  log('Validating links & redirects…');
  tick();

  report.technologies = Array.from(techMap.values()).sort(
    (a, b) => b.confidence - a.confidence || a.name.localeCompare(b.name),
  );
  report.contacts = finalizeContacts(accContacts);
  report.shopify = finalizeShopify(shopify, report.pages);
  report.security =
    homeSecurity ||
    analyzeSecurity(config.startUrl, {}, [], '');

  // Validate a capped sample of links (broken-link detection).
  await validateLinks(report, host);

  aggregate(report);
  report.progress.phase = 'done';
  report.progress.finishedAt = new Date().toISOString();
  report.progress.elapsedMs = Date.now() - startTime;
  log(`Crawl complete — ${report.pages.length} pages, ${report.issues.length} site-wide issues.`);
  tick();
  return report;
}

// Validate internal + a sample of external links for broken-link reporting.
async function validateLinks(report: CrawlReport, host: string): Promise<void> {
  const crawledStatus = new Map<string, number>();
  for (const p of report.pages) crawledStatus.set(p.url.replace(/\/$/, ''), p.status);

  const toCheck = new Map<string, { external: boolean; from: string }>();
  for (const page of report.pages) {
    for (const link of page.links) {
      const key = link.href.replace(/\/$/, '');
      if (crawledStatus.has(key)) continue;
      if (toCheck.has(key)) continue;
      toCheck.set(key, { external: link.external, from: page.url });
    }
  }

  // Cap external checks to control cost/time.
  const entries = Array.from(toCheck.entries());
  const external = entries.filter(([, v]) => v.external).slice(0, 60);
  const internal = entries.filter(([, v]) => !v.external).slice(0, 120);
  const sample = [...internal, ...external];

  const results = new Map<string, number>();
  const batchSize = 10;
  for (let i = 0; i < sample.length; i += batchSize) {
    const batch = sample.slice(i, i + batchSize);
    const statuses = await Promise.all(batch.map(([url]) => checkStatus(url)));
    batch.forEach(([url], idx) => results.set(url, statuses[idx]));
  }

  report.brokenLinks = [];
  for (const [url, meta] of toCheck) {
    const status = results.get(url) ?? crawledStatus.get(url);
    if (status !== undefined && (status === 0 || status >= 400)) {
      report.brokenLinks.push({ url, status: status, from: meta.from, external: meta.external });
    }
  }
}

function aggregate(report: CrawlReport): void {
  const pages = report.pages.filter((p) => p.status > 0 && p.status < 400);
  const allIssues: Issue[] = [];

  // Duplicate title detection.
  const titleCounts = new Map<string, number>();
  for (const p of pages) {
    if (p.meta.title) titleCounts.set(p.meta.title, (titleCounts.get(p.meta.title) || 0) + 1);
  }
  let duplicateTitles = 0;
  for (const [, count] of titleCounts) if (count > 1) duplicateTitles += count;

  // Orphan pages: crawled pages that no other page links to (excluding home).
  const linkedTargets = new Set<string>();
  for (const p of report.pages) for (const l of p.links) if (!l.external) linkedTargets.add(l.href.replace(/\/$/, ''));
  const orphanPages = pages.filter(
    (p) => p.category !== 'home' && !linkedTargets.has(p.url.replace(/\/$/, '')),
  ).length;

  for (const p of report.pages) allIssues.push(...p.issues);

  // Site-wide synthesized issues.
  if (duplicateTitles > 0) {
    allIssues.push({
      id: 'site-dup-titles',
      category: 'seo',
      severity: 'medium',
      title: 'Duplicate title tags',
      detail: `${duplicateTitles} pages share a title with at least one other page.`,
      recommendation: 'Make every page title unique and descriptive.',
    });
  }
  if (orphanPages > 0) {
    allIssues.push({
      id: 'site-orphans',
      category: 'seo',
      severity: 'low',
      title: 'Orphan pages detected',
      detail: `${orphanPages} crawled pages are not linked from any other crawled page.`,
      recommendation: 'Add internal links to orphan pages so users and crawlers can find them.',
    });
  }
  for (const bl of report.brokenLinks.slice(0, 50)) {
    allIssues.push({
      id: 'broken-' + bl.url,
      category: 'links',
      severity: bl.external ? 'low' : 'high',
      title: `Broken ${bl.external ? 'external' : 'internal'} link (${bl.status || 'no response'})`,
      detail: `${bl.url} (linked from ${bl.from})`,
      url: bl.from,
      recommendation: 'Fix or remove the link, or set up a redirect.',
    });
  }
  if (!report.sitemap.found) {
    allIssues.push({ id: 'no-sitemap', category: 'seo', severity: 'medium', title: 'No XML sitemap found', detail: 'Could not locate sitemap.xml.', recommendation: 'Generate and submit an XML sitemap to search engines.' });
  }
  if (!report.security.https) {
    allIssues.push({ id: 'no-https', category: 'security', severity: 'critical', title: 'Site not served over HTTPS', detail: 'The homepage is not using HTTPS.', recommendation: 'Install an SSL certificate and force HTTPS.' });
  }
  if (!report.security.csp) {
    allIssues.push({ id: 'no-csp', category: 'security', severity: 'medium', title: 'No Content-Security-Policy', detail: 'CSP header is missing, increasing XSS risk.', recommendation: 'Define a Content-Security-Policy header.' });
  }
  if (report.security.mixedContent.length > 0) {
    allIssues.push({ id: 'mixed-content', category: 'security', severity: 'high', title: 'Mixed content', detail: `${report.security.mixedContent.length} insecure resource(s) loaded over HTTP.`, recommendation: 'Serve all resources over HTTPS.' });
  }

  report.issues = dedupeIssues(allIssues);

  // Stats.
  const totalImages = pages.reduce((s, p) => s + p.images.length, 0);
  const imagesMissingAlt = pages.reduce(
    (s, p) => s + p.images.filter((i) => i.alt === null || i.alt.trim() === '').length,
    0,
  );
  const totalScripts = pages.reduce((s, p) => s + p.scripts.length, 0);
  const totalLinks = pages.reduce((s, p) => s + p.links.length, 0);
  const redirects = report.pages.filter((p) => p.redirectChain.length > 0).length;
  const avgLoadMs = pages.length ? Math.round(pages.reduce((s, p) => s + p.loadMs, 0) / pages.length) : 0;
  const totalBytes = report.pages.reduce((s, p) => s + p.bytes, 0);
  const missingTitles = pages.filter((p) => !p.meta.title).length;
  const missingDescriptions = pages.filter((p) => !p.meta.description).length;
  const thinPages = pages.filter((p) => p.meta.wordCount < 200 && p.category !== 'cart').length;

  report.stats = {
    totalPages: report.pages.length,
    totalImages,
    imagesMissingAlt,
    totalScripts,
    totalLinks,
    brokenLinks: report.brokenLinks.length,
    redirects,
    avgLoadMs,
    totalBytes,
    missingTitles,
    missingDescriptions,
    duplicateTitles,
    orphanPages,
    thinPages,
  };

  // Scores.
  const avg = (sel: (p: PageRecord) => number) =>
    pages.length ? Math.round(pages.reduce((s, p) => s + sel(p), 0) / pages.length) : 0;
  const seo = avg((p) => p.score.seo);
  const performance = avg((p) => p.score.perf);
  const accessibility = avg((p) => p.score.a11y);
  const securityScore = gradeToScore(report.security.grade);
  const health = Math.round(
    100 - Math.min(100, (report.issues.filter((i) => i.severity === 'critical').length * 15 +
      report.issues.filter((i) => i.severity === 'high').length * 6 +
      report.issues.filter((i) => i.severity === 'medium').length * 2)),
  );
  report.scores = {
    seo,
    performance,
    accessibility,
    security: securityScore,
    health,
    overall: Math.round((seo + performance + accessibility + securityScore + health) / 5),
  };
}

function gradeToScore(grade: string): number {
  return { A: 95, B: 82, C: 68, D: 50, F: 30 }[grade] ?? 50;
}

function dedupeIssues(issues: Issue[]): Issue[] {
  const seen = new Set<string>();
  const out: Issue[] = [];
  const order: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
  for (const i of issues.sort((a, b) => order[a.severity] - order[b.severity])) {
    const key = i.id + '|' + (i.url || '');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(i);
  }
  return out;
}

function emptyMeta() {
  return {
    title: null,
    titleLength: 0,
    description: null,
    descriptionLength: 0,
    canonical: null,
    robotsMeta: null,
    viewport: null,
    charset: null,
    lang: null,
    ogTags: {},
    twitterTags: {},
    h1: [],
    h2: [],
    h3Count: 0,
    wordCount: 0,
  };
}
