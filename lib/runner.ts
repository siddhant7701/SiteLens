// Orchestrates a crawl as a background job. In a production deployment this is
// where a Redis/BullMQ worker would pick the job up; here we run it in-process.
import { createReport, setLive, persist } from './store';
import { runCrawl } from './crawler/engine';
import { generateAi } from './ai';
import type { CrawlConfig, CrawlReport } from './types';

export function startCrawlJob(config: CrawlConfig): CrawlReport {
  const report = createReport(config);

  // Fire-and-forget background execution.
  (async () => {
    try {
      await runCrawl(report, (r) => setLive(r));
      report.ai = await generateAi(report);
      setLive(report);
      await persist(report);
    } catch (err) {
      report.progress.phase = 'error';
      report.progress.finishedAt = new Date().toISOString();
      report.progress.log.push({
        ts: new Date().toISOString(),
        msg: 'Crawl failed: ' + (err instanceof Error ? err.message : String(err)),
      });
      setLive(report);
      await persist(report).catch(() => {});
    }
  })();

  return report;
}

export function normalizeUrl(input: string): string {
  let url = input.trim();
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  // Validate.
  const u = new URL(url);
  return u.toString();
}

export function buildConfig(input: string, opts: Partial<CrawlConfig> = {}): CrawlConfig {
  return {
    startUrl: normalizeUrl(input),
    maxPages: clampNum(opts.maxPages, 5, 300, 60),
    maxDepth: clampNum(opts.maxDepth, 1, 6, 3),
    concurrency: clampNum(opts.concurrency, 1, 12, 6),
    respectRobots: opts.respectRobots ?? true,
    renderJs: opts.renderJs ?? false,
  };
}

function clampNum(v: number | undefined, min: number, max: number, def: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return def;
  return Math.max(min, Math.min(max, Math.round(v)));
}
