'use client';
import { useState } from 'react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  RadialBarChart, RadialBar, Legend, CartesianGrid,
} from 'recharts';
import {
  ExternalLink, Mail, Phone, MapPin, Globe, CheckCircle2, XCircle, AlertTriangle,
  Download, FileJson, FileSpreadsheet, FileText, Copy, Link2, ShoppingBag, Sparkles,
} from 'lucide-react';
import clsx from 'clsx';
import type { CrawlReport, PageRecord, Severity } from '@/lib/types';
import { Card, StatCard, ScoreRing, SevBadge, Badge, ProgressBar, scoreColor, EmptyState } from './ui';
import { DataTable, type Column } from './DataTable';
import { SiteTree } from './SiteTree';
import { usePageDrawer } from './PageDrawer';

const sevOrder: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

// Maps an issue category to the dashboard section that lists it.
function issueSection(category: string): string {
  const map: Record<string, string> = {
    seo: 'seo', metadata: 'metadata', schema: 'schema', performance: 'performance',
    accessibility: 'accessibility', images: 'images', security: 'security',
    shopify: 'shopify', links: 'broken',
  };
  return map[category] || 'seo';
}

function StatusPill({ status }: { status: number }) {
  const color = status === 0 || status >= 400 ? 'red' : status >= 300 ? 'medium' : 'green';
  const cls = color === 'red' ? 'text-red-500 bg-red-500/10' : color === 'medium' ? 'text-amber-500 bg-amber-500/10' : 'text-emerald-500 bg-emerald-500/10';
  return <span className={clsx('font-mono text-xs px-1.5 py-0.5 rounded', cls)}>{status || 'ERR'}</span>;
}

function urlCell(url: string) {
  return (
    <a href={url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
      aria-label={`Open ${url} in a new tab`}
      className="text-brand-400 hover:underline inline-flex items-center gap-1 max-w-[420px] truncate focus:outline-none focus:ring-2 focus:ring-brand-500/40 rounded">
      <span className="truncate">{url.replace(/^https?:\/\//, '')}</span>
      <ExternalLink size={11} className="shrink-0 opacity-60" />
    </a>
  );
}

// ---------------- Overview ----------------
export function Overview({ report, go }: { report: CrawlReport; go: (id: string) => void }) {
  const s = report.scores;
  const st = report.stats;
  const scoreData = [
    { name: 'SEO', value: s.seo }, { name: 'Performance', value: s.performance },
    { name: 'Accessibility', value: s.accessibility }, { name: 'Security', value: s.security },
    { name: 'Health', value: s.health },
  ];
  const sevCounts = (['critical', 'high', 'medium', 'low', 'info'] as Severity[]).map((sev) => ({
    name: sev, value: report.issues.filter((i) => i.severity === sev).length,
  }));
  const sevColors: Record<string, string> = { critical: '#f04438', high: '#f79009', medium: '#fdb022', low: '#98a2b3', info: '#53b1fd' };

  return (
    <div className="space-y-5">
      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-1 flex flex-col items-center justify-center">
          <ScoreRing value={s.overall} size={140} label="overall" />
          <p className="mt-3 font-semibold">{report.domain}</p>
          <p className="text-xs muted">{st.totalPages} pages analysed</p>
        </Card>
        <Card title="Category scores" className="lg:col-span-2">
          <div className="space-y-3">
            {scoreData.map((d) => (
              <div key={d.name}>
                <div className="flex justify-between text-sm mb-1">
                  <span>{d.name}</span>
                  <span className="font-semibold" style={{ color: scoreColor(d.value) }}>{d.value}</span>
                </div>
                <ProgressBar value={d.value} color={scoreColor(d.value)} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Pages" value={st.totalPages} sub={`${st.orphanPages} orphan`} delay={0} onClick={() => go('crawl')} />
        <StatCard label="Issues" value={report.issues.length} sub={`${sevCounts[0].value} critical · ${sevCounts[1].value} high`} delay={0.05} onClick={() => go('seo')} />
        <StatCard label="Technologies" value={report.technologies.length} sub={report.shopify.isShopify ? 'Shopify store' : 'detected'} delay={0.1} onClick={() => go('tech')} />
        <StatCard label="Broken links" value={st.brokenLinks} sub={`${st.redirects} redirects`} delay={0.15} onClick={() => go('broken')} />
        <StatCard label="Avg load" value={`${st.avgLoadMs}ms`} sub="server response" delay={0.2} onClick={() => go('performance')} />
        <StatCard label="Images" value={st.totalImages} sub={`${st.imagesMissingAlt} missing alt`} delay={0.25} onClick={() => go('images')} />
        <StatCard label="Security" value={report.security.grade} sub={report.security.https ? 'HTTPS' : 'no HTTPS'} delay={0.3} onClick={() => go('security')} />
        <StatCard label="Missing meta" value={st.missingDescriptions} sub={`${st.missingTitles} missing titles`} delay={0.35} onClick={() => go('metadata')} />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card title="Issues by severity">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={sevCounts}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="name" stroke="var(--muted)" fontSize={12} />
              <YAxis stroke="var(--muted)" fontSize={12} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'transparent' }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {sevCounts.map((c) => <Cell key={c.name} fill={sevColors[c.name]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="AI summary" action={<button onClick={() => go('ai')} className="text-xs text-brand-400">View all →</button>}>
          {report.ai ? (
            <div>
              <p className="text-sm leading-relaxed">{report.ai.summary}</p>
              <div className="mt-3 flex items-center gap-2">
                <Badge tone="brand"><Sparkles size={12} /> {report.ai.generatedBy === 'openai' ? 'GPT' : 'Heuristic AI'}</Badge>
              </div>
            </div>
          ) : <p className="text-sm muted">AI report is generated after the crawl completes.</p>}
        </Card>
      </div>

      <Card title="Top issues" action={<button onClick={() => go('seo')} className="text-xs text-brand-400">All issues →</button>}>
        <div className="space-y-2">
          {report.issues.slice(0, 6).map((i) => (
            <button key={i.id} onClick={() => go(issueSection(i.category))}
              aria-label={`Go to ${i.category} section: ${i.title}`}
              className="w-full text-left flex items-start gap-3 panel-soft p-3 hover-row transition focus:outline-none focus:ring-2 focus:ring-brand-500/50 rounded-xl">
              <SevBadge severity={i.severity} />
              <div className="min-w-0">
                <p className="font-medium text-sm">{i.title}</p>
                <p className="text-xs muted truncate">{i.detail}</p>
              </div>
            </button>
          ))}
          {report.issues.length === 0 && <EmptyState title="No issues found 🎉" />}
        </div>
      </Card>
    </div>
  );
}

const tooltipStyle = { background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 };

// ---------------- Full Site Crawl ----------------
export function FullCrawl({ report }: { report: CrawlReport }) {
  const { open } = usePageDrawer();
  const cols: Column<PageRecord>[] = [
    { key: 'url', header: 'URL', searchable: true, sortValue: (p) => p.url, render: (p) => <span className="text-brand-400 truncate max-w-[360px] block">{p.path}</span> },
    { key: 'cat', header: 'Type', sortValue: (p) => p.category, render: (p) => <Badge>{p.category}</Badge> },
    { key: 'status', header: 'Status', align: 'center', sortValue: (p) => p.status, render: (p) => <StatusPill status={p.status} /> },
    { key: 'depth', header: 'Depth', align: 'center', sortValue: (p) => p.depth },
    { key: 'seo', header: 'SEO', align: 'center', sortValue: (p) => p.score.seo, render: (p) => <ScoreCell n={p.score.seo} /> },
    { key: 'perf', header: 'Perf', align: 'center', sortValue: (p) => p.score.perf, render: (p) => <ScoreCell n={p.score.perf} /> },
    { key: 'words', header: 'Words', align: 'right', sortValue: (p) => p.meta.wordCount, render: (p) => p.meta.wordCount },
    { key: 'issues', header: 'Issues', align: 'center', sortValue: (p) => p.issues.length, render: (p) => p.issues.length },
  ];
  return (
    <div className="grid lg:grid-cols-3 gap-5">
      <Card title="Site tree" className="lg:col-span-1">
        <SiteTree pages={report.pages} onSelect={open} />
      </Card>
      <Card title={`All pages (${report.pages.length})`} action={<span className="text-xs muted">Click any row for details</span>} className="lg:col-span-2">
        <DataTable rows={report.pages} columns={cols} onRowClick={open} rowLabel={(p) => `View details for ${p.path}`}
          searchKeys={(p) => p.url + ' ' + (p.meta.title || '')} />
      </Card>
    </div>
  );
}

function ScoreCell({ n }: { n: number }) {
  return <span className="font-semibold text-xs" style={{ color: scoreColor(n) }}>{n}</span>;
}

// ---------------- Technologies ----------------
export function Technologies({ report }: { report: CrawlReport }) {
  const grouped = report.technologies.reduce<Record<string, typeof report.technologies>>((acc, t) => {
    (acc[t.category] ||= []).push(t);
    return acc;
  }, {});
  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label="Technologies" value={report.technologies.length} />
        <StatCard label="Categories" value={Object.keys(grouped).length} />
        <StatCard label="Platform" value={report.shopify.isShopify ? 'Shopify' : (report.technologies.find((t) => t.category === 'CMS')?.name || '—')} />
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(grouped).map(([cat, techs]) => (
          <Card key={cat} title={cat}>
            <div className="flex flex-wrap gap-2">
              {techs.map((t) => (
                <div key={t.name} className="panel-soft px-3 py-2 rounded-xl" title={t.evidence}>
                  <div className="text-sm font-medium">{t.name}</div>
                  <div className="text-[10px] muted">{Math.round(t.confidence * 100)}% confidence</div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ---------------- Generic issue list ----------------
export function IssueList({ report, categories, title }: { report: CrawlReport; categories: string[]; title: string }) {
  const { openUrl } = usePageDrawer();
  const issues = report.issues.filter((i) => categories.includes(i.category)).sort((a, b) => sevOrder[a.severity] - sevOrder[b.severity]);
  const cols: Column<typeof issues[number]>[] = [
    { key: 'sev', header: 'Severity', sortValue: (i) => sevOrder[i.severity], render: (i) => <SevBadge severity={i.severity} /> },
    { key: 'title', header: 'Issue', sortValue: (i) => i.title, render: (i) => <div><div className="font-medium">{i.title}</div><div className="text-xs muted">{i.detail}</div></div> },
    { key: 'url', header: 'Page', render: (i) => i.url ? urlCell(i.url) : <span className="muted">site-wide</span> },
    { key: 'rec', header: 'Recommendation', render: (i) => <span className="text-xs muted">{i.recommendation || '—'}</span> },
  ];
  return (
    <Card title={`${title} (${issues.length})`}>
      <DataTable rows={issues} columns={cols}
        onRowClick={(i) => i.url && openUrl(i.url)}
        rowLabel={(i) => i.url ? `View affected page for: ${i.title}` : i.title}
        searchKeys={(i) => i.title + ' ' + i.detail + ' ' + (i.url || '')}
        empty="No issues in this category 🎉" />
    </Card>
  );
}

// ---------------- SEO ----------------
export function SeoAudit({ report }: { report: CrawlReport }) {
  const st = report.stats;
  const tiles = [
    { label: 'Missing titles', value: st.missingTitles, bad: st.missingTitles > 0 },
    { label: 'Missing descriptions', value: st.missingDescriptions, bad: st.missingDescriptions > 0 },
    { label: 'Duplicate titles', value: st.duplicateTitles, bad: st.duplicateTitles > 0 },
    { label: 'Thin content', value: st.thinPages, bad: st.thinPages > 0 },
    { label: 'Orphan pages', value: st.orphanPages, bad: st.orphanPages > 0 },
    { label: 'Sitemap', value: report.sitemap.found ? 'Yes' : 'No', bad: !report.sitemap.found },
    { label: 'Robots.txt', value: report.robots.found ? 'Yes' : 'No', bad: !report.robots.found },
    { label: 'Avg SEO', value: report.scores.seo, bad: report.scores.seo < 70 },
  ];
  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tiles.map((t) => (
          <div key={t.label} className="panel p-4">
            <div className="text-xs uppercase muted">{t.label}</div>
            <div className={clsx('text-2xl font-bold mt-1', t.bad ? 'text-red-500' : 'text-emerald-500')}>{t.value}</div>
          </div>
        ))}
      </div>
      <IssueList report={report} categories={['seo', 'metadata', 'schema']} title="SEO issues" />
    </div>
  );
}

// ---------------- Performance ----------------
export function Performance({ report }: { report: CrawlReport }) {
  const { open } = usePageDrawer();
  const pages = report.pages.filter((p) => p.status > 0 && p.status < 400);
  const slowest = [...pages].sort((a, b) => b.loadMs - a.loadMs).slice(0, 10).map((p) => ({ name: p.path.slice(0, 24) || '/', ms: p.loadMs }));
  const cols: Column<PageRecord>[] = [
    { key: 'url', header: 'URL', render: (p) => urlCell(p.url), sortValue: (p) => p.url },
    { key: 'load', header: 'Load ms', align: 'right', sortValue: (p) => p.loadMs, render: (p) => <span className={p.loadMs > 2000 ? 'text-red-500' : ''}>{p.loadMs}</span> },
    { key: 'kb', header: 'HTML KB', align: 'right', sortValue: (p) => p.bytes, render: (p) => Math.round(p.bytes / 1024) },
    { key: 'scripts', header: 'Scripts', align: 'right', sortValue: (p) => p.scripts.length, render: (p) => p.scripts.length },
    { key: 'css', header: 'CSS', align: 'right', sortValue: (p) => p.stylesheets.length, render: (p) => p.stylesheets.length },
    { key: 'perf', header: 'Score', align: 'center', sortValue: (p) => p.score.perf, render: (p) => <ScoreCell n={p.score.perf} /> },
  ];
  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-4 gap-4">
        <StatCard label="Avg perf score" value={report.scores.performance} />
        <StatCard label="Avg load" value={`${report.stats.avgLoadMs}ms`} />
        <StatCard label="Total weight" value={`${Math.round(report.stats.totalBytes / 1024)} KB`} />
        <StatCard label="Total scripts" value={report.stats.totalScripts} />
      </div>
      <Card title="Slowest pages">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={slowest} layout="vertical" margin={{ left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
            <XAxis type="number" stroke="var(--muted)" fontSize={11} />
            <YAxis type="category" dataKey="name" width={150} stroke="var(--muted)" fontSize={11} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'transparent' }} />
            <Bar dataKey="ms" fill="#327bff" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <Card title="Per-page performance" action={<span className="text-xs muted">Click a row for details</span>}>
        <DataTable rows={pages} columns={cols} onRowClick={open} rowLabel={(p) => `View details for ${p.path}`} searchKeys={(p) => p.url} />
      </Card>
      <IssueList report={report} categories={['performance']} title="Performance issues" />
    </div>
  );
}

// ---------------- Security ----------------
export function Security({ report }: { report: CrawlReport }) {
  const s = report.security;
  const checks = [
    { label: 'HTTPS', ok: s.https }, { label: 'HSTS', ok: s.hsts }, { label: 'Content-Security-Policy', ok: s.csp },
    { label: 'X-Frame-Options', ok: s.xFrameOptions }, { label: 'X-Content-Type-Options', ok: s.xContentTypeOptions },
    { label: 'Referrer-Policy', ok: s.referrerPolicy }, { label: 'Permissions-Policy', ok: s.permissionsPolicy },
    { label: 'No mixed content', ok: s.mixedContent.length === 0 },
  ];
  return (
    <div className="space-y-5">
      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="flex flex-col items-center justify-center">
          <div className="text-6xl font-extrabold" style={{ color: scoreColor(report.scores.security) }}>{s.grade}</div>
          <p className="muted text-sm mt-2">Security grade</p>
        </Card>
        <Card title="Security headers" className="lg:col-span-2">
          <div className="grid sm:grid-cols-2 gap-2">
            {checks.map((c) => (
              <div key={c.label} className="flex items-center gap-2 panel-soft px-3 py-2">
                {c.ok ? <CheckCircle2 size={16} className="text-emerald-500" /> : <XCircle size={16} className="text-red-500" />}
                <span className="text-sm">{c.label}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      {s.mixedContent.length > 0 && (
        <Card title={`Mixed content (${s.mixedContent.length})`}>
          <div className="space-y-1 text-sm font-mono">
            {s.mixedContent.map((m) => <div key={m} className="text-red-500 truncate flex items-center gap-2"><AlertTriangle size={13} /> {m}</div>)}
          </div>
        </Card>
      )}
      {s.cookies.length > 0 && (
        <Card title={`Cookies (${s.cookies.length})`}>
          <DataTable rows={s.cookies} columns={[
            { key: 'name', header: 'Name', render: (c) => <span className="font-mono text-xs">{c.name}</span> },
            { key: 'secure', header: 'Secure', align: 'center', render: (c) => c.secure ? '✅' : '❌' },
            { key: 'httpOnly', header: 'HttpOnly', align: 'center', render: (c) => c.httpOnly ? '✅' : '❌' },
            { key: 'sameSite', header: 'SameSite', align: 'center', render: (c) => c.sameSite || '—' },
          ]} />
        </Card>
      )}
      <IssueList report={report} categories={['security']} title="Security issues" />
    </div>
  );
}

// ---------------- Shopify ----------------
export function Shopify({ report }: { report: CrawlReport }) {
  const sh = report.shopify;
  if (!sh.isShopify) return <EmptyState title="Not a Shopify store" hint="Shopify-specific analysis appears when a Shopify storefront is detected." />;
  const appBlocks = [
    { title: 'All apps', items: sh.apps }, { title: 'Payment', items: sh.paymentApps },
    { title: 'Reviews', items: sh.reviewApps }, { title: 'Subscriptions', items: sh.subscriptionApps },
  ];
  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-4 gap-4">
        <StatCard label="Theme" value={sh.theme || 'Unknown'} icon={<ShoppingBag size={16} />} />
        <StatCard label="Product pages" value={sh.productPages} />
        <StatCard label="Collections" value={sh.collectionPages} />
        <StatCard label="Apps detected" value={sh.apps.length} />
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {appBlocks.map((b) => (
          <Card key={b.title} title={b.title}>
            {b.items.length ? <div className="flex flex-wrap gap-2">{b.items.map((a) => <Badge key={a} tone="brand">{a}</Badge>)}</div>
              : <p className="text-sm muted">None detected</p>}
          </Card>
        ))}
      </div>
      <Card title="CRO & conversion observations">
        <div className="space-y-2">
          {sh.observations.map((o) => (
            <div key={o.id} className="flex items-start gap-3 panel-soft p-3">
              <SevBadge severity={o.severity} />
              <div><p className="font-medium text-sm">{o.title}</p><p className="text-xs muted">{o.detail}</p>
                {o.recommendation && <p className="text-xs text-brand-400 mt-1">→ {o.recommendation}</p>}</div>
            </div>
          ))}
          {sh.observations.length === 0 && <p className="text-sm muted">No major CRO gaps detected.</p>}
        </div>
      </Card>
    </div>
  );
}

// ---------------- Scripts & Assets ----------------
export function Scripts({ report }: { report: CrawlReport }) {
  const all = report.pages.flatMap((p) => p.scripts.filter((s) => s.src).map((s) => ({ ...s, page: p.path })));
  const cols: Column<typeof all[number]>[] = [
    { key: 'src', header: 'Script', sortValue: (s) => s.src || '', render: (s) => <span className="font-mono text-xs truncate max-w-[420px] block">{s.src}</span> },
    { key: 'async', header: 'Async', align: 'center', render: (s) => s.async ? '✅' : '' },
    { key: 'defer', header: 'Defer', align: 'center', render: (s) => s.defer ? '✅' : '' },
    { key: 'page', header: 'Page', render: (s) => <span className="text-xs muted">{s.page}</span> },
  ];
  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label="External scripts" value={all.length} />
        <StatCard label="Render-blocking" value={all.filter((s) => !s.async && !s.defer).length} />
        <StatCard label="Stylesheets" value={report.pages.reduce((n, p) => n + p.stylesheets.length, 0)} />
      </div>
      <Card title="Scripts"><DataTable rows={all} columns={cols} searchKeys={(s) => (s.src || '') + ' ' + s.page} /></Card>
    </div>
  );
}

// ---------------- Images ----------------
export function Images({ report }: { report: CrawlReport }) {
  const all = report.pages.flatMap((p) => p.images.map((im) => ({ ...im, page: p.path })));
  const cols: Column<typeof all[number]>[] = [
    { key: 'src', header: 'Image', sortValue: (i) => i.src, render: (i) => <a href={i.src} target="_blank" rel="noreferrer" className="text-brand-400 hover:underline font-mono text-xs truncate max-w-[360px] block">{i.src.split('/').pop()}</a> },
    { key: 'alt', header: 'Alt text', render: (i) => i.alt ? <span className="text-sm">{i.alt}</span> : <Badge tone="red">missing</Badge> },
    { key: 'fmt', header: 'Format', align: 'center', sortValue: (i) => i.format || '', render: (i) => <Badge>{i.format}</Badge> },
    { key: 'lazy', header: 'Lazy', align: 'center', render: (i) => i.loading === 'lazy' ? '✅' : '—' },
    { key: 'page', header: 'Page', render: (i) => <span className="text-xs muted truncate max-w-[180px] block">{i.page}</span> },
  ];
  const fmtData = Object.entries(all.reduce<Record<string, number>>((a, i) => { a[i.format || 'unknown'] = (a[i.format || 'unknown'] || 0) + 1; return a; }, {})).map(([name, value]) => ({ name, value }));
  const COLORS = ['#327bff', '#7c3aed', '#12b76a', '#f79009', '#f04438', '#06b6d4'];
  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label="Total images" value={all.length} />
        <StatCard label="Missing alt" value={all.filter((i) => !i.alt).length} />
        <StatCard label="Legacy formats" value={all.filter((i) => i.format === 'jpg' || i.format === 'png').length} />
      </div>
      <div className="grid lg:grid-cols-3 gap-5">
        <Card title="Formats" className="lg:col-span-1">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={fmtData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                {fmtData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Images" className="lg:col-span-2"><DataTable rows={all} columns={cols} searchKeys={(i) => i.src + ' ' + (i.alt || '')} /></Card>
      </div>
    </div>
  );
}

// ---------------- Internal Links ----------------
export function InternalLinks({ report }: { report: CrawlReport }) {
  const { openUrl } = usePageDrawer();
  const counts = new Map<string, number>();
  for (const p of report.pages) for (const l of p.links) if (!l.external) counts.set(l.href, (counts.get(l.href) || 0) + 1);
  const ranked = report.pages.map((p) => ({ path: p.path, url: p.url, inbound: counts.get(p.url) || counts.get(p.url.replace(/\/$/, '')) || 0, outbound: p.links.filter((l) => !l.external).length, depth: p.depth }))
    .sort((a, b) => b.inbound - a.inbound);
  const cols: Column<typeof ranked[number]>[] = [
    { key: 'url', header: 'Page', render: (r) => urlCell(r.url), sortValue: (r) => r.url },
    { key: 'inbound', header: 'Inbound', align: 'right', sortValue: (r) => r.inbound, render: (r) => <span className={r.inbound === 0 ? 'text-red-500' : ''}>{r.inbound}</span> },
    { key: 'outbound', header: 'Outbound', align: 'right', sortValue: (r) => r.outbound },
    { key: 'depth', header: 'Depth', align: 'center', sortValue: (r) => r.depth },
  ];
  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label="Internal links" value={report.stats.totalLinks} />
        <StatCard label="Orphan pages" value={report.stats.orphanPages} />
        <StatCard label="Max depth" value={Math.max(0, ...report.pages.map((p) => p.depth))} />
      </div>
      <Card title="Internal link equity (by inbound links)" action={<span className="text-xs muted">Click a row for details</span>}>
        <DataTable rows={ranked} columns={cols} onRowClick={(r) => openUrl(r.url)} rowLabel={(r) => `View details for ${r.path}`} searchKeys={(r) => r.url} />
      </Card>
    </div>
  );
}

// ---------------- Broken Links ----------------
export function BrokenLinks({ report }: { report: CrawlReport }) {
  const cols: Column<typeof report.brokenLinks[number]>[] = [
    { key: 'url', header: 'Broken URL', sortValue: (b) => b.url, render: (b) => <span className="font-mono text-xs text-red-500 truncate max-w-[380px] block">{b.url}</span> },
    { key: 'status', header: 'Status', align: 'center', sortValue: (b) => b.status, render: (b) => <StatusPill status={b.status} /> },
    { key: 'type', header: 'Type', align: 'center', sortValue: (b) => (b.external ? 1 : 0), render: (b) => <Badge>{b.external ? 'external' : 'internal'}</Badge> },
    { key: 'from', header: 'Found on', render: (b) => urlCell(b.from) },
  ];
  return <Card title={`Broken links (${report.brokenLinks.length})`}>
    <DataTable rows={report.brokenLinks} columns={cols} searchKeys={(b) => b.url + ' ' + b.from} empty="No broken links found 🎉" />
  </Card>;
}

// ---------------- Redirects ----------------
export function Redirects({ report }: { report: CrawlReport }) {
  const rows = report.pages.filter((p) => p.redirectChain.length > 0).flatMap((p) => p.redirectChain.map((r) => ({ ...r, hops: p.redirectChain.length })));
  const cols: Column<typeof rows[number]>[] = [
    { key: 'from', header: 'From', render: (r) => <span className="font-mono text-xs truncate max-w-[320px] block">{r.from}</span> },
    { key: 'to', header: 'To', render: (r) => <span className="font-mono text-xs text-brand-400 truncate max-w-[320px] block">{r.to}</span> },
    { key: 'status', header: 'Status', align: 'center', sortValue: (r) => r.status, render: (r) => <Badge>{r.status}</Badge> },
    { key: 'hops', header: 'Chain length', align: 'center', sortValue: (r) => r.hops, render: (r) => <span className={r.hops > 1 ? 'text-amber-500' : ''}>{r.hops}</span> },
  ];
  return <Card title={`Redirects (${rows.length})`}><DataTable rows={rows} columns={cols} searchKeys={(r) => r.from + ' ' + r.to} empty="No redirects detected" /></Card>;
}

// ---------------- Blog ----------------
export function Blog({ report }: { report: CrawlReport }) {
  const { open } = usePageDrawer();
  const posts = report.pages.filter((p) => p.category === 'blog');
  const cols: Column<PageRecord>[] = [
    { key: 'title', header: 'Title', sortValue: (p) => p.meta.title || '', render: (p) => <div><div className="font-medium">{p.meta.title || '—'}</div><a href={p.url} target="_blank" rel="noreferrer" className="text-xs text-brand-400">{p.path}</a></div> },
    { key: 'words', header: 'Words', align: 'right', sortValue: (p) => p.meta.wordCount, render: (p) => <span className={p.meta.wordCount < 300 ? 'text-amber-500' : ''}>{p.meta.wordCount}</span> },
    { key: 'h2', header: 'H2s', align: 'center', sortValue: (p) => p.meta.h2.length, render: (p) => p.meta.h2.length },
    { key: 'seo', header: 'SEO', align: 'center', sortValue: (p) => p.score.seo, render: (p) => <ScoreCell n={p.score.seo} /> },
  ];
  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label="Blog posts" value={posts.length} />
        <StatCard label="Avg words" value={posts.length ? Math.round(posts.reduce((s, p) => s + p.meta.wordCount, 0) / posts.length) : 0} />
        <StatCard label="Thin posts" value={posts.filter((p) => p.meta.wordCount < 300).length} />
      </div>
      <Card title="Blog analysis" action={posts.length ? <span className="text-xs muted">Click a row for details</span> : undefined}><DataTable rows={posts} columns={cols} onRowClick={open} rowLabel={(p) => `View details for ${p.path}`} searchKeys={(p) => (p.meta.title || '') + ' ' + p.url} empty="No blog pages found" /></Card>
    </div>
  );
}

// ---------------- Metadata Explorer ----------------
export function Metadata({ report }: { report: CrawlReport }) {
  const { open } = usePageDrawer();
  const cols: Column<PageRecord>[] = [
    { key: 'path', header: 'Page', sortValue: (p) => p.path, render: (p) => urlCell(p.url) },
    { key: 'title', header: 'Title', sortValue: (p) => p.meta.titleLength, render: (p) => <div><div className="text-sm truncate max-w-[280px]">{p.meta.title || <span className="text-red-500">missing</span>}</div><div className="text-[10px] muted">{p.meta.titleLength} chars</div></div> },
    { key: 'desc', header: 'Description', sortValue: (p) => p.meta.descriptionLength, render: (p) => <div><div className="text-xs truncate max-w-[280px] muted">{p.meta.description || <span className="text-red-500">missing</span>}</div><div className="text-[10px] muted">{p.meta.descriptionLength} chars</div></div> },
    { key: 'og', header: 'OG', align: 'center', render: (p) => Object.keys(p.meta.ogTags).length > 0 ? '✅' : '❌' },
    { key: 'canon', header: 'Canonical', align: 'center', render: (p) => p.meta.canonical ? '✅' : '❌' },
  ];
  return <Card title="Metadata explorer" action={<span className="text-xs muted">Click a row for details</span>}><DataTable rows={report.pages} columns={cols} onRowClick={open} rowLabel={(p) => `View details for ${p.path}`} searchKeys={(p) => p.url + ' ' + (p.meta.title || '') + ' ' + (p.meta.description || '')} /></Card>;
}

// ---------------- Schema ----------------
export function Schema({ report }: { report: CrawlReport }) {
  const { openUrl } = usePageDrawer();
  const rows = report.pages.flatMap((p) => p.schemas.map((s) => ({ ...s, page: p.path, url: p.url })));
  const typeCounts = Object.entries(rows.reduce<Record<string, number>>((a, s) => { a[s.type] = (a[s.type] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]);
  const cols: Column<typeof rows[number]>[] = [
    { key: 'type', header: 'Schema type', sortValue: (s) => s.type, render: (s) => <Badge tone={s.valid ? 'brand' : 'red'}>{s.type}</Badge> },
    { key: 'format', header: 'Format', align: 'center', sortValue: (s) => s.format },
    { key: 'valid', header: 'Valid', align: 'center', render: (s) => s.valid ? '✅' : '❌' },
    { key: 'page', header: 'Page', render: (s) => urlCell(s.url) },
  ];
  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label="Schema blocks" value={rows.length} />
        <StatCard label="Unique types" value={typeCounts.length} />
        <StatCard label="Pages without schema" value={report.pages.filter((p) => p.schemas.length === 0).length} />
      </div>
      <div className="flex flex-wrap gap-2">{typeCounts.map(([t, n]) => <Badge key={t} tone="brand">{t} · {n}</Badge>)}</div>
      <Card title="Structured data"><DataTable rows={rows} columns={cols} onRowClick={(s) => openUrl(s.url)} rowLabel={(s) => `View details for ${s.page}`} searchKeys={(s) => s.type + ' ' + s.page} empty="No structured data found" /></Card>
    </div>
  );
}

// ---------------- Tracking Pixels ----------------
export function Pixels({ report }: { report: CrawlReport }) {
  const all = Array.from(new Set(report.pages.flatMap((p) => p.pixels)));
  const adTech = report.technologies.filter((t) => ['Advertising', 'Analytics', 'Tag Manager'].includes(t.category));
  return (
    <div className="space-y-5">
      <Card title="Tracking pixels detected">
        {all.length ? <div className="flex flex-wrap gap-2">{all.map((p) => <Badge key={p} tone="brand">{p}</Badge>)}</div>
          : <p className="text-sm muted">No tracking pixels detected.</p>}
      </Card>
      <Card title="Analytics & advertising stack">
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
          {adTech.map((t) => (
            <div key={t.name} className="panel-soft p-3"><div className="font-medium text-sm">{t.name}</div><div className="text-xs muted">{t.category}</div></div>
          ))}
          {adTech.length === 0 && <p className="text-sm muted">No analytics/advertising tools detected.</p>}
        </div>
      </Card>
    </div>
  );
}

// ---------------- Contacts & Social ----------------
export function Contacts({ report }: { report: CrawlReport }) {
  const c = report.contacts;
  return (
    <div className="grid md:grid-cols-2 gap-5">
      <Card title={`Emails (${c.emails.length})`}>
        {c.emails.length ? <div className="space-y-1">{c.emails.map((e) => <div key={e} className="flex items-center gap-2 text-sm"><Mail size={14} className="muted" /><a href={`mailto:${e}`} className="text-brand-400 hover:underline">{e}</a></div>)}</div> : <p className="text-sm muted">None found</p>}
      </Card>
      <Card title={`Phones (${c.phones.length})`}>
        {c.phones.length ? <div className="space-y-1">{c.phones.map((p) => <div key={p} className="flex items-center gap-2 text-sm"><Phone size={14} className="muted" /><span>{p}</span></div>)}</div> : <p className="text-sm muted">None found</p>}
      </Card>
      <Card title={`Social profiles (${c.socials.length})`}>
        {c.socials.length ? <div className="space-y-1">{c.socials.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm hover:text-brand-400"><Globe size={14} className="muted" /><span className="font-medium">{s.network}</span><span className="text-xs muted truncate">{s.url.replace(/^https?:\/\//, '')}</span></a>)}</div> : <p className="text-sm muted">None found</p>}
      </Card>
      <Card title={`Addresses (${c.addresses.length})`}>
        {c.addresses.length ? <div className="space-y-1">{c.addresses.map((a) => <div key={a} className="flex items-start gap-2 text-sm"><MapPin size={14} className="muted mt-0.5" /><span>{a}</span></div>)}</div> : <p className="text-sm muted">None found</p>}
      </Card>
    </div>
  );
}

// ---------------- AI Recommendations ----------------
export function AiRecs({ report }: { report: CrawlReport }) {
  const ai = report.ai;
  const [copied, setCopied] = useState('');
  if (!ai) return <EmptyState title="Generating AI report…" hint="The AI report is produced once the crawl finishes." />;
  const copy = (text: string, key: string) => { navigator.clipboard?.writeText(text); setCopied(key); setTimeout(() => setCopied(''), 1500); };
  return (
    <div className="space-y-5">
      <Card title="Executive summary" action={<Badge tone="brand"><Sparkles size={12} /> {ai.generatedBy === 'openai' ? 'GPT' : 'Heuristic AI'}</Badge>}>
        <p className="text-sm leading-relaxed">{ai.summary}</p>
        <div className="grid sm:grid-cols-2 gap-2 mt-4">
          {ai.highlights.map((h, i) => <div key={i} className="flex items-start gap-2 text-sm panel-soft p-2.5"><CheckCircle2 size={15} className="text-brand-400 mt-0.5 shrink-0" />{h}</div>)}
        </div>
      </Card>
      <Card title="Prioritised recommendations">
        <div className="space-y-2">
          {ai.recommendations.map((r, i) => (
            <div key={i} className="flex items-start gap-3 panel-soft p-3">
              <SevBadge severity={r.priority} />
              <div><div className="flex items-center gap-2"><span className="font-medium text-sm">{r.title}</span><Badge>{r.area}</Badge></div><p className="text-xs muted mt-1">{r.detail}</p></div>
            </div>
          ))}
        </div>
      </Card>
      <div className="grid md:grid-cols-2 gap-5">
        <Card title="CRO suggestions"><ul className="space-y-2">{ai.cro.map((c, i) => <li key={i} className="text-sm flex gap-2"><span className="text-brand-400">›</span>{c}</li>)}</ul></Card>
        <Card title="Growth opportunities"><ul className="space-y-2">{ai.growth.map((g, i) => <li key={i} className="text-sm flex gap-2"><span className="text-emerald-500">›</span>{g}</li>)}</ul></Card>
      </div>
      <Card title="Client proposal" action={<button onClick={() => copy(ai.proposal, 'prop')} className="text-xs text-brand-400 flex items-center gap-1"><Copy size={12} />{copied === 'prop' ? 'Copied!' : 'Copy'}</button>}>
        <p className="text-sm leading-relaxed whitespace-pre-line">{ai.proposal}</p>
      </Card>
      <Card title="Agency pitch" action={<button onClick={() => copy(ai.pitch, 'pitch')} className="text-xs text-brand-400 flex items-center gap-1"><Copy size={12} />{copied === 'pitch' ? 'Copied!' : 'Copy'}</button>}>
        <p className="text-sm leading-relaxed whitespace-pre-line">{ai.pitch}</p>
      </Card>
    </div>
  );
}

// ---------------- Export Center ----------------
export function ExportCenter({ report }: { report: CrawlReport }) {
  const base = `/api/export/${report.id}`;
  const [shareCopied, setShareCopied] = useState(false);
  const exports = [
    { icon: <FileSpreadsheet size={22} />, title: 'Excel workbook', desc: '13 hyperlinked sheets — pages, SEO, tech, images, scripts, security, performance, blog, broken links, recommendations, Shopify, contacts.', href: `${base}?format=xlsx`, color: 'text-emerald-500' },
    { icon: <FileText size={22} />, title: 'CSV — all pages', desc: 'Flat page-level export for spreadsheets & BI tools.', href: `${base}?format=csv&sheet=pages`, color: 'text-brand-400' },
    { icon: <FileText size={22} />, title: 'CSV — issues', desc: 'Every issue with severity, page and recommendation.', href: `${base}?format=csv&sheet=issues`, color: 'text-amber-500' },
    { icon: <FileJson size={22} />, title: 'JSON — full report', desc: 'Complete structured crawl data for integrations & APIs.', href: `${base}?format=json`, color: 'text-violet-500' },
  ];
  const share = () => {
    const url = typeof window !== 'undefined' ? `${window.location.origin}/dashboard/${report.id}` : '';
    navigator.clipboard?.writeText(url); setShareCopied(true); setTimeout(() => setShareCopied(false), 1500);
  };
  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-4">
        {exports.map((e) => (
          <a key={e.title} href={e.href} className="panel p-5 flex items-start gap-4 hover:-translate-y-1 transition">
            <div className={clsx('shrink-0', e.color)}>{e.icon}</div>
            <div className="flex-1"><div className="flex items-center gap-2 font-semibold">{e.title} <Download size={14} className="muted" /></div><p className="text-sm muted mt-1">{e.desc}</p></div>
          </a>
        ))}
      </div>
      <Card title="Shareable report link">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 panel-soft px-3 py-2 rounded-xl flex-1 min-w-[240px]"><Link2 size={15} className="muted" /><span className="text-sm truncate">/dashboard/{report.id}</span></div>
          <button onClick={share} className="rounded-xl bg-gradient-to-r from-brand-500 to-violet-600 px-4 py-2 text-white text-sm font-medium">{shareCopied ? 'Copied!' : 'Copy link'}</button>
        </div>
        <p className="text-xs muted mt-2">Anyone with this link and access to the server can view the report. Report data is persisted as structured JSON.</p>
      </Card>
    </div>
  );
}
