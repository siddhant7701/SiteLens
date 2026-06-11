'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard, Network, Cpu, Search as SearchIcon, Gauge, Accessibility, ShieldCheck,
  ShoppingBag, FileCode2, Image as ImageIcon, Link2, Unlink, GitBranch, Newspaper, Tags,
  Braces, Crosshair, Contact, Sparkles, Download, PanelLeftClose, PanelLeft, Moon, Sun,
  Layers, ArrowLeft, Loader2, RefreshCw,
} from 'lucide-react';
import clsx from 'clsx';
import { useTheme } from './theme';
import { scoreColor } from './ui';
import { ErrorBoundary } from './ErrorBoundary';
import { PageDrawerProvider } from './PageDrawer';
import type { CrawlReport } from '@/lib/types';
import {
  Overview, FullCrawl, Technologies, SeoAudit, Performance, Security, Shopify, Scripts,
  Images, InternalLinks, BrokenLinks, Redirects, Blog, Metadata, Schema, Pixels, Contacts,
  AiRecs, ExportCenter, IssueList,
} from './sections';

const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Summary' },
  { id: 'crawl', label: 'Full Site Crawl', icon: Network, group: 'Summary' },
  { id: 'tech', label: 'Technologies', icon: Cpu, group: 'Summary' },
  { id: 'seo', label: 'SEO Audit', icon: SearchIcon, group: 'Audits' },
  { id: 'performance', label: 'Performance', icon: Gauge, group: 'Audits' },
  { id: 'accessibility', label: 'Accessibility', icon: Accessibility, group: 'Audits' },
  { id: 'security', label: 'Security', icon: ShieldCheck, group: 'Audits' },
  { id: 'shopify', label: 'Shopify Analysis', icon: ShoppingBag, group: 'Audits' },
  { id: 'scripts', label: 'Scripts & Assets', icon: FileCode2, group: 'Assets' },
  { id: 'images', label: 'Images & Media', icon: ImageIcon, group: 'Assets' },
  { id: 'links', label: 'Internal Links', icon: Link2, group: 'Structure' },
  { id: 'broken', label: 'Broken Links', icon: Unlink, group: 'Structure' },
  { id: 'redirects', label: 'Redirect Chains', icon: GitBranch, group: 'Structure' },
  { id: 'blog', label: 'Blog Analysis', icon: Newspaper, group: 'Content' },
  { id: 'metadata', label: 'Metadata Explorer', icon: Tags, group: 'Content' },
  { id: 'schema', label: 'Schema Markup', icon: Braces, group: 'Content' },
  { id: 'pixels', label: 'Tracking Pixels', icon: Crosshair, group: 'Content' },
  { id: 'contacts', label: 'Contact & Social', icon: Contact, group: 'Content' },
  { id: 'ai', label: 'AI Recommendations', icon: Sparkles, group: 'Intelligence' },
  { id: 'export', label: 'Export Center', icon: Download, group: 'Intelligence' },
] as const;

type SectionId = (typeof NAV)[number]['id'];

export default function Dashboard({ id }: { id: string }) {
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const [report, setReport] = useState<CrawlReport | null>(null);
  const [section, setSection] = useState<SectionId>('overview');
  const [collapsed, setCollapsed] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchReport = useCallback(async () => {
    try {
      const res = await fetch(`/api/crawl/${id}`, { cache: 'no-store' });
      if (res.status === 404) { setNotFound(true); return; }
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data: CrawlReport = await res.json();
      setReport(data);
      setLoadError(null);
      if (data.progress.phase !== 'done' && data.progress.phase !== 'error') {
        pollRef.current = setTimeout(fetchReport, 1200);
      }
    } catch (e) {
      // Surface the reason instead of spinning forever, and keep retrying.
      setLoadError(e instanceof Error ? e.message : 'Could not reach the server');
      pollRef.current = setTimeout(fetchReport, 2000);
    }
  }, [id]);

  useEffect(() => {
    fetchReport();
    return () => { if (pollRef.current) clearTimeout(pollRef.current); };
  }, [fetchReport]);

  if (notFound) {
    return <CenterMsg title="Report not found" action={<button onClick={() => router.push('/')} className="text-brand-400">← Back home</button>} />;
  }
  if (!report) {
    return (
      <CenterMsg
        title={loadError ? 'Trouble loading the report' : 'Loading report…'}
        spin={!loadError}
        action={loadError ? (
          <div className="text-sm">
            <p className="text-red-500 mb-1">{loadError}</p>
            <p className="muted text-xs">Is the dev server running? Retrying automatically…</p>
          </div>
        ) : undefined}
      />
    );
  }

  const crawling = report.progress.phase !== 'done' && report.progress.phase !== 'error';

  return (
    <PageDrawerProvider report={report}>
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className={clsx('shrink-0 border-r border-[var(--border)] glass sticky top-0 h-screen overflow-y-auto transition-all duration-300', collapsed ? 'w-[68px]' : 'w-[248px]')}>
        <div className="flex items-center gap-2.5 px-4 h-16 border-b border-[var(--border)]">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shrink-0"><Layers size={19} /></div>
          {!collapsed && <div className="min-w-0"><div className="font-bold leading-tight">SiteLens</div><div className="text-[11px] muted truncate">{report.domain}</div></div>}
        </div>
        <nav className="py-3">
          {groupNav().map(([group, items]) => (
            <div key={group} className="mb-1.5">
              {!collapsed && <div className="px-4 pt-2 pb-1 text-[10px] uppercase tracking-wider muted">{group}</div>}
              {items.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button key={item.id} onClick={() => setSection(item.id)} title={item.label}
                    aria-current={active ? 'page' : undefined}
                    className={clsx('w-full flex items-center gap-3 px-4 py-2 text-sm transition relative focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:ring-inset',
                      active ? 'text-brand-400 font-medium' : 'muted hover:text-[var(--text)]')}>
                    {active && <motion.div layoutId="active-nav" className="absolute left-0 top-0 bottom-0 w-[3px] bg-brand-500 rounded-r" />}
                    <Icon size={17} className="shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 glass border-b border-[var(--border)] h-16 flex items-center justify-between px-5 gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setCollapsed((c) => !c)} className="panel grid h-9 w-9 place-items-center rounded-lg shrink-0">
              {collapsed ? <PanelLeft size={17} /> : <PanelLeftClose size={17} />}
            </button>
            <button onClick={() => router.push('/')} className="panel grid h-9 w-9 place-items-center rounded-lg shrink-0"><ArrowLeft size={17} /></button>
            <div className="min-w-0">
              <h1 className="font-semibold leading-tight truncate">{NAV.find((n) => n.id === section)?.label}</h1>
              <p className="text-[11px] muted truncate">{report.config.startUrl}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!crawling && (
              <div className="hidden sm:flex items-center gap-1.5 panel px-3 py-1.5 rounded-lg">
                <span className="text-xs muted">Score</span>
                <span className="font-bold text-sm" style={{ color: scoreColor(report.scores.overall) }}>{report.scores.overall}</span>
              </div>
            )}
            <button onClick={() => fetchReport()} className="panel grid h-9 w-9 place-items-center rounded-lg" title="Refresh"><RefreshCw size={16} /></button>
            <button onClick={toggle} className="panel grid h-9 w-9 place-items-center rounded-lg">{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}</button>
          </div>
        </header>

        {crawling && <CrawlProgress report={report} />}

        <main className="p-5 md:p-6 flex-1">
          <AnimatePresence mode="wait">
            <motion.div key={section} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <ErrorBoundary section={section}>
                {renderSection(section, report, setSection)}
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
    </PageDrawerProvider>
  );
}

function renderSection(section: SectionId, report: CrawlReport, go: (id: SectionId) => void) {
  switch (section) {
    case 'overview': return <Overview report={report} go={(id) => go(id as SectionId)} />;
    case 'crawl': return <FullCrawl report={report} />;
    case 'tech': return <Technologies report={report} />;
    case 'seo': return <SeoAudit report={report} />;
    case 'performance': return <Performance report={report} />;
    case 'accessibility': return <IssueList report={report} categories={['accessibility', 'images']} title="Accessibility issues" />;
    case 'security': return <Security report={report} />;
    case 'shopify': return <Shopify report={report} />;
    case 'scripts': return <Scripts report={report} />;
    case 'images': return <Images report={report} />;
    case 'links': return <InternalLinks report={report} />;
    case 'broken': return <BrokenLinks report={report} />;
    case 'redirects': return <Redirects report={report} />;
    case 'blog': return <Blog report={report} />;
    case 'metadata': return <Metadata report={report} />;
    case 'schema': return <Schema report={report} />;
    case 'pixels': return <Pixels report={report} />;
    case 'contacts': return <Contacts report={report} />;
    case 'ai': return <AiRecs report={report} />;
    case 'export': return <ExportCenter report={report} />;
    default: return null;
  }
}

function CrawlProgress({ report }: { report: CrawlReport }) {
  const p = report.progress;
  const pct = Math.min(100, Math.round((p.crawled / Math.max(1, report.config.maxPages)) * 100));
  return (
    <div className="border-b border-[var(--border)] bg-brand-500/5 px-5 py-3">
      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <Loader2 size={16} className="animate-spin text-brand-400" />
          <span className="text-sm font-medium capitalize">{p.phase}…</span>
          {p.currentUrl && <span className="text-xs muted truncate max-w-[360px]">{p.currentUrl}</span>}
        </div>
        <div className="flex items-center gap-4 text-xs muted">
          <span>Crawled <b className="text-[var(--text)]">{p.crawled}</b></span>
          <span>Queued <b className="text-[var(--text)]">{p.queued}</b></span>
          <span>Discovered <b className="text-[var(--text)]">{p.discovered}</b></span>
          {p.failed > 0 && <span className="text-red-500">Failed {p.failed}</span>}
        </div>
      </div>
      <div className="h-1.5 w-full rounded-full bg-[var(--border)] overflow-hidden">
        <motion.div className="h-full bg-gradient-to-r from-brand-500 to-violet-500" animate={{ width: `${pct}%` }} transition={{ duration: 0.4 }} />
      </div>
      {p.log.length > 0 && <p className="text-[11px] muted mt-1.5 truncate">{p.log[p.log.length - 1].msg}</p>}
    </div>
  );
}

function groupNav(): [string, typeof NAV[number][]][] {
  const groups: Record<string, typeof NAV[number][]> = {};
  for (const item of NAV) (groups[item.group] ||= []).push(item);
  return Object.entries(groups);
}

function CenterMsg({ title, spin, action }: { title: string; spin?: boolean; action?: React.ReactNode }) {
  return (
    <div className="min-h-screen grid place-items-center grid-bg">
      <div className="text-center">
        {spin && <Loader2 size={28} className="animate-spin text-brand-400 mx-auto mb-3" />}
        <p className="font-medium">{title}</p>
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}
