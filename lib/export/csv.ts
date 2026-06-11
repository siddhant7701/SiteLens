import type { CrawlReport } from '../types';

function esc(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function pagesCsv(report: CrawlReport): string {
  const header = ['url', 'category', 'status', 'depth', 'title', 'description', 'h1', 'words', 'seo', 'perf', 'a11y', 'loadMs', 'issues'];
  const rows = report.pages.map((p) =>
    [
      p.url, p.category, p.status, p.depth, p.meta.title, p.meta.description,
      p.meta.h1[0] || '', p.meta.wordCount, p.score.seo, p.score.perf, p.score.a11y,
      p.loadMs, p.issues.length,
    ].map(esc).join(','),
  );
  return [header.join(','), ...rows].join('\n');
}

export function issuesCsv(report: CrawlReport): string {
  const header = ['severity', 'category', 'title', 'detail', 'url', 'recommendation'];
  const rows = report.issues.map((i) =>
    [i.severity, i.category, i.title, i.detail, i.url || '', i.recommendation || ''].map(esc).join(','),
  );
  return [header.join(','), ...rows].join('\n');
}
