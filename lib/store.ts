// In-memory + JSON-on-disk store for crawl reports.
// Swap-in target: this module is the single seam where MongoDB/Postgres + Redis
// would plug in. The rest of the app only depends on these functions.
import { promises as fs } from 'fs';
import path from 'path';
import type { CrawlConfig, CrawlReport } from './types';
import { emptyShopify } from './analyzers/shopify';

const DATA_DIR = path.join(process.cwd(), '.data', 'reports');

// Live reports kept in memory while crawling (progress updates land here).
const live = new Map<string, CrawlReport>();

function makeId(): string {
  // Time-sortable-ish id without Date.now in hot paths.
  return 'rpt_' + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
}

export function createReport(config: CrawlConfig): CrawlReport {
  const id = makeId();
  const domain = safeDomain(config.startUrl);
  const report: CrawlReport = {
    id,
    config,
    domain,
    progress: {
      phase: 'queued',
      discovered: 0,
      crawled: 0,
      failed: 0,
      queued: 0,
      currentUrl: null,
      startedAt: new Date().toISOString(),
      finishedAt: null,
      elapsedMs: 0,
      log: [],
    },
    pages: [],
    technologies: [],
    security: {
      https: false, hsts: false, csp: false, xFrameOptions: false,
      xContentTypeOptions: false, referrerPolicy: false, permissionsPolicy: false,
      mixedContent: [], cookies: [], headers: {}, grade: 'F',
    },
    shopify: emptyShopify(),
    contacts: { emails: [], phones: [], addresses: [], socials: [] },
    sitemap: { found: false, url: null, urlCount: 0 },
    robots: { found: false, content: null, sitemaps: [], disallow: [] },
    brokenLinks: [],
    issues: [],
    scores: { overall: 0, seo: 0, performance: 0, accessibility: 0, security: 0, health: 0 },
    stats: {
      totalPages: 0, totalImages: 0, imagesMissingAlt: 0, totalScripts: 0, totalLinks: 0,
      brokenLinks: 0, redirects: 0, avgLoadMs: 0, totalBytes: 0, missingTitles: 0,
      missingDescriptions: 0, duplicateTitles: 0, orphanPages: 0, thinPages: 0,
    },
    ai: null,
  };
  live.set(id, report);
  return report;
}

export function getLive(id: string): CrawlReport | undefined {
  return live.get(id);
}

export function setLive(report: CrawlReport): void {
  live.set(report.id, report);
}

export async function persist(report: CrawlReport): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(path.join(DATA_DIR, `${report.id}.json`), JSON.stringify(report), 'utf-8');
}

export async function loadReport(id: string): Promise<CrawlReport | null> {
  const inMemory = live.get(id);
  if (inMemory) return inMemory;
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, `${id}.json`), 'utf-8');
    return JSON.parse(raw) as CrawlReport;
  } catch {
    return null;
  }
}

export async function listReports(): Promise<
  { id: string; domain: string; startedAt: string; phase: string; pages: number; overall: number }[]
> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const files = await fs.readdir(DATA_DIR);
    const out = [];
    for (const f of files.filter((f) => f.endsWith('.json'))) {
      try {
        const r = JSON.parse(await fs.readFile(path.join(DATA_DIR, f), 'utf-8')) as CrawlReport;
        out.push({
          id: r.id,
          domain: r.domain,
          startedAt: r.progress.startedAt,
          phase: r.progress.phase,
          pages: r.pages.length,
          overall: r.scores.overall,
        });
      } catch {
        /* skip corrupt */
      }
    }
    return out.sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1));
  } catch {
    return [];
  }
}

function safeDomain(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}
