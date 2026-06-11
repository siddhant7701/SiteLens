import ExcelJS from 'exceljs';
import type { CrawlReport } from '../types';

// Builds a multi-sheet, hyperlinked, agency-grade Excel workbook.
export async function buildExcel(report: CrawlReport): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SiteLens';
  wb.created = new Date(report.progress.startedAt);

  const HEADER_FILL: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1A5CF5' },
  };
  const styleHeader = (row: ExcelJS.Row) => {
    row.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
      cell.fill = HEADER_FILL;
      cell.alignment = { vertical: 'middle' };
    });
    row.height = 20;
  };

  // ---------- Overview ----------
  const ov = wb.addWorksheet('Overview', { properties: { tabColor: { argb: 'FF1A5CF5' } } });
  ov.columns = [{ width: 32 }, { width: 60 }];
  ov.addRow(['SiteLens Website Intelligence Report']).font = { bold: true, size: 16 };
  ov.addRow([]);
  const meta: [string, string | number][] = [
    ['Domain', report.domain],
    ['Start URL', report.config.startUrl],
    ['Crawled at', report.progress.startedAt],
    ['Pages crawled', report.stats.totalPages],
    ['Overall score', `${report.scores.overall}/100`],
    ['SEO score', `${report.scores.seo}/100`],
    ['Performance score', `${report.scores.performance}/100`],
    ['Accessibility score', `${report.scores.accessibility}/100`],
    ['Security grade', report.security.grade],
    ['Health score', `${report.scores.health}/100`],
    ['Total issues', report.issues.length],
    ['Broken links', report.stats.brokenLinks],
    ['Technologies detected', report.technologies.length],
    ['Shopify store', report.shopify.isShopify ? 'Yes' : 'No'],
  ];
  for (const [k, v] of meta) {
    const r = ov.addRow([k, v]);
    r.getCell(1).font = { bold: true };
  }
  ov.addRow([]);
  const navRow = ov.addRow(['Jump to:', '']);
  navRow.getCell(1).font = { bold: true };
  const sheetsForNav = ['All Pages', 'SEO Issues', 'Technologies', 'Images', 'Scripts', 'Security', 'Performance', 'Blog Pages', 'Broken Links', 'Recommendations', 'Shopify Insights', 'Contacts & Socials'];
  let navLine = ov.rowCount;
  for (const name of sheetsForNav) {
    const r = ov.addRow(['', name]);
    const cell = r.getCell(2);
    cell.value = { text: `→ ${name}`, hyperlink: `#'${name}'!A1` };
    cell.font = { color: { argb: 'FF1A5CF5' }, underline: true };
  }
  void navLine;

  // ---------- All Pages ----------
  const pages = wb.addWorksheet('All Pages');
  pages.columns = [
    { header: 'URL', key: 'url', width: 55 },
    { header: 'Category', key: 'cat', width: 12 },
    { header: 'Status', key: 'status', width: 8 },
    { header: 'Depth', key: 'depth', width: 7 },
    { header: 'Title', key: 'title', width: 40 },
    { header: 'SEO', key: 'seo', width: 7 },
    { header: 'Perf', key: 'perf', width: 7 },
    { header: 'A11y', key: 'a11y', width: 7 },
    { header: 'Words', key: 'words', width: 8 },
    { header: 'Load ms', key: 'load', width: 9 },
    { header: 'Issues', key: 'issues', width: 8 },
  ];
  styleHeader(pages.getRow(1));
  for (const p of report.pages) {
    const row = pages.addRow({
      url: p.url, cat: p.category, status: p.status, depth: p.depth,
      title: p.meta.title || '—', seo: p.score.seo, perf: p.score.perf,
      a11y: p.score.a11y, words: p.meta.wordCount, load: p.loadMs, issues: p.issues.length,
    });
    row.getCell('url').value = { text: p.url, hyperlink: p.url };
    row.getCell('url').font = { color: { argb: 'FF1A5CF5' }, underline: true };
    if (p.status >= 400 || p.status === 0) row.getCell('status').font = { color: { argb: 'FFD92D20' }, bold: true };
  }
  pages.autoFilter = 'A1:K1';
  pages.views = [{ state: 'frozen', ySplit: 1 }];

  // ---------- SEO Issues ----------
  addIssueSheet(wb, 'SEO Issues', report.issues.filter((i) => ['seo', 'metadata', 'schema'].includes(i.category)), styleHeader);

  // ---------- Technologies ----------
  const tech = wb.addWorksheet('Technologies');
  tech.columns = [
    { header: 'Technology', key: 'name', width: 28 },
    { header: 'Category', key: 'cat', width: 22 },
    { header: 'Confidence', key: 'conf', width: 12 },
    { header: 'Evidence', key: 'ev', width: 50 },
  ];
  styleHeader(tech.getRow(1));
  for (const t of report.technologies) {
    tech.addRow({ name: t.name, cat: t.category, conf: `${Math.round(t.confidence * 100)}%`, ev: t.evidence });
  }
  tech.autoFilter = 'A1:D1';

  // ---------- Images ----------
  const imgs = wb.addWorksheet('Images');
  imgs.columns = [
    { header: 'Page', key: 'page', width: 45 },
    { header: 'Image src', key: 'src', width: 55 },
    { header: 'Alt text', key: 'alt', width: 35 },
    { header: 'Format', key: 'fmt', width: 10 },
    { header: 'Lazy', key: 'lazy', width: 8 },
  ];
  styleHeader(imgs.getRow(1));
  for (const p of report.pages) {
    for (const im of p.images.slice(0, 40)) {
      const r = imgs.addRow({ page: p.url, src: im.src, alt: im.alt || '⚠ MISSING', fmt: im.format, lazy: im.loading === 'lazy' ? 'yes' : 'no' });
      if (!im.alt) r.getCell('alt').font = { color: { argb: 'FFD92D20' } };
    }
  }
  imgs.autoFilter = 'A1:E1';

  // ---------- Scripts ----------
  const scripts = wb.addWorksheet('Scripts');
  scripts.columns = [
    { header: 'Page', key: 'page', width: 45 },
    { header: 'Script src', key: 'src', width: 60 },
    { header: 'Async', key: 'async', width: 8 },
    { header: 'Defer', key: 'defer', width: 8 },
    { header: 'Inline', key: 'inline', width: 8 },
  ];
  styleHeader(scripts.getRow(1));
  for (const p of report.pages) {
    for (const sc of p.scripts.filter((s) => s.src).slice(0, 30)) {
      scripts.addRow({ page: p.url, src: sc.src, async: sc.async ? 'yes' : '', defer: sc.defer ? 'yes' : '', inline: sc.inline ? 'yes' : '' });
    }
  }
  scripts.autoFilter = 'A1:E1';

  // ---------- Security ----------
  const sec = wb.addWorksheet('Security');
  sec.columns = [{ width: 32 }, { width: 50 }];
  sec.addRow(['Security Audit']).font = { bold: true, size: 14 };
  sec.addRow([]);
  const secRows: [string, string][] = [
    ['Grade', report.security.grade],
    ['HTTPS', yn(report.security.https)],
    ['HSTS', yn(report.security.hsts)],
    ['Content-Security-Policy', yn(report.security.csp)],
    ['X-Frame-Options', yn(report.security.xFrameOptions)],
    ['X-Content-Type-Options', yn(report.security.xContentTypeOptions)],
    ['Referrer-Policy', yn(report.security.referrerPolicy)],
    ['Permissions-Policy', yn(report.security.permissionsPolicy)],
    ['Mixed content items', String(report.security.mixedContent.length)],
    ['Cookies', String(report.security.cookies.length)],
  ];
  for (const [k, v] of secRows) {
    const r = sec.addRow([k, v]);
    r.getCell(1).font = { bold: true };
  }

  // ---------- Performance ----------
  const perf = wb.addWorksheet('Performance');
  perf.columns = [
    { header: 'URL', key: 'url', width: 55 },
    { header: 'Load ms', key: 'load', width: 10 },
    { header: 'HTML KB', key: 'kb', width: 10 },
    { header: 'Scripts', key: 'scripts', width: 9 },
    { header: 'Stylesheets', key: 'css', width: 11 },
    { header: 'Images', key: 'imgs', width: 9 },
    { header: 'Perf score', key: 'score', width: 11 },
  ];
  styleHeader(perf.getRow(1));
  for (const p of report.pages.filter((p) => p.status < 400 && p.status > 0)) {
    perf.addRow({ url: p.url, load: p.loadMs, kb: Math.round(p.bytes / 1024), scripts: p.scripts.length, css: p.stylesheets.length, imgs: p.images.length, score: p.score.perf });
  }
  perf.autoFilter = 'A1:G1';

  // ---------- Blog Pages ----------
  const blog = wb.addWorksheet('Blog Pages');
  blog.columns = [
    { header: 'URL', key: 'url', width: 55 },
    { header: 'Title', key: 'title', width: 45 },
    { header: 'Words', key: 'words', width: 9 },
    { header: 'H2s', key: 'h2', width: 7 },
    { header: 'SEO', key: 'seo', width: 7 },
  ];
  styleHeader(blog.getRow(1));
  for (const p of report.pages.filter((p) => p.category === 'blog')) {
    blog.addRow({ url: p.url, title: p.meta.title || '—', words: p.meta.wordCount, h2: p.meta.h2.length, seo: p.score.seo });
  }

  // ---------- Broken Links ----------
  const broken = wb.addWorksheet('Broken Links');
  broken.columns = [
    { header: 'Broken URL', key: 'url', width: 55 },
    { header: 'Status', key: 'status', width: 9 },
    { header: 'Type', key: 'type', width: 10 },
    { header: 'Found on', key: 'from', width: 55 },
  ];
  styleHeader(broken.getRow(1));
  for (const b of report.brokenLinks) {
    broken.addRow({ url: b.url, status: b.status || 'none', type: b.external ? 'external' : 'internal', from: b.from });
  }

  // ---------- Recommendations ----------
  const rec = wb.addWorksheet('Recommendations');
  rec.columns = [
    { header: 'Area', key: 'area', width: 18 },
    { header: 'Priority', key: 'pri', width: 12 },
    { header: 'Title', key: 'title', width: 40 },
    { header: 'Detail', key: 'detail', width: 70 },
  ];
  styleHeader(rec.getRow(1));
  for (const r of report.ai?.recommendations || []) {
    rec.addRow({ area: r.area, pri: r.priority, title: r.title, detail: r.detail });
  }

  // ---------- Shopify Insights ----------
  const shop = wb.addWorksheet('Shopify Insights');
  shop.columns = [{ width: 28 }, { width: 60 }];
  shop.addRow(['Shopify Analysis']).font = { bold: true, size: 14 };
  shop.addRow([]);
  shop.addRow(['Is Shopify', yn(report.shopify.isShopify)]);
  shop.addRow(['Theme', report.shopify.theme || '—']);
  shop.addRow(['Product pages', String(report.shopify.productPages)]);
  shop.addRow(['Collection pages', String(report.shopify.collectionPages)]);
  shop.addRow(['Apps', report.shopify.apps.join(', ') || '—']);
  shop.addRow(['Payment apps', report.shopify.paymentApps.join(', ') || '—']);
  shop.addRow(['Review apps', report.shopify.reviewApps.join(', ') || '—']);
  shop.addRow(['Subscription apps', report.shopify.subscriptionApps.join(', ') || '—']);

  // ---------- Contacts & Socials ----------
  const con = wb.addWorksheet('Contacts & Socials');
  con.columns = [{ header: 'Type', width: 16 }, { header: 'Value', width: 60 }];
  styleHeader(con.getRow(1));
  for (const e of report.contacts.emails) con.addRow(['Email', e]);
  for (const p of report.contacts.phones) con.addRow(['Phone', p]);
  for (const s of report.contacts.socials) con.addRow([s.network, s.url]);
  for (const a of report.contacts.addresses) con.addRow(['Address', a]);

  const out = await wb.xlsx.writeBuffer();
  return Buffer.from(out);
}

function addIssueSheet(
  wb: ExcelJS.Workbook,
  name: string,
  issues: CrawlReport['issues'],
  styleHeader: (row: ExcelJS.Row) => void,
) {
  const ws = wb.addWorksheet(name);
  ws.columns = [
    { header: 'Severity', key: 'sev', width: 12 },
    { header: 'Category', key: 'cat', width: 14 },
    { header: 'Issue', key: 'title', width: 40 },
    { header: 'Detail', key: 'detail', width: 55 },
    { header: 'URL', key: 'url', width: 50 },
    { header: 'Recommendation', key: 'rec', width: 55 },
  ];
  styleHeader(ws.getRow(1));
  const colors: Record<string, string> = { critical: 'FFD92D20', high: 'FFF79009', medium: 'FFFDB022', low: 'FF98A2B3', info: 'FF98A2B3' };
  for (const i of issues) {
    const row = ws.addRow({ sev: i.severity, cat: i.category, title: i.title, detail: i.detail, url: i.url || '', rec: i.recommendation || '' });
    row.getCell('sev').font = { bold: true, color: { argb: colors[i.severity] || 'FF000000' } };
    if (i.url) {
      row.getCell('url').value = { text: i.url, hyperlink: i.url };
      row.getCell('url').font = { color: { argb: 'FF1A5CF5' }, underline: true };
    }
  }
  ws.autoFilter = 'A1:F1';
  ws.views = [{ state: 'frozen', ySplit: 1 }];
}

function yn(b: boolean): string {
  return b ? 'Yes' : 'No';
}
