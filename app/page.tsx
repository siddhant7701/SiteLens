'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Search, Zap, ShieldCheck, ShoppingBag, Gauge, Sparkles, Globe, ArrowRight,
} from 'lucide-react';
import { SiteNav, SiteFooter } from '@/components/SiteNav';

interface RecentReport {
  id: string; domain: string; startedAt: string; phase: string; pages: number; overall: number;
}

export default function Home() {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [maxPages, setMaxPages] = useState(60);
  const [maxDepth, setMaxDepth] = useState(3);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recent, setRecent] = useState<RecentReport[]>([]);

  useEffect(() => {
    fetch('/api/crawl').then((r) => r.json()).then((d) => setRecent(d.reports || [])).catch(() => {});
  }, []);

  const start = async () => {
    if (!url.trim()) return setError('Enter a website URL');
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, maxPages, maxDepth }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to start');
      router.push(`/dashboard/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to start crawl');
      setLoading(false);
    }
  };

  const features = [
    { icon: <Search size={18} />, title: 'Smart Crawler', desc: 'Queue-based recursive crawl with sitemap & robots parsing, depth control, and priority pages.' },
    { icon: <Gauge size={18} />, title: 'Performance', desc: 'Payload, render-blocking, lazy-loading, and Core Web Vitals heuristics per page.' },
    { icon: <Zap size={18} />, title: 'Tech Detection', desc: 'BuiltWith-style fingerprinting of frameworks, CMS, CDNs, pixels, fonts & integrations.' },
    { icon: <ShieldCheck size={18} />, title: 'Security Audit', desc: 'SSL, HSTS, CSP, security headers, cookies and mixed-content detection.' },
    { icon: <ShoppingBag size={18} />, title: 'Shopify Analysis', desc: 'Theme & app detection, review/payment/subscription apps and CRO suggestions.' },
    { icon: <Sparkles size={18} />, title: 'AI Recommendations', desc: 'Auto-generated proposal, agency pitch, CRO & growth opportunities.' },
  ];

  return (
    <main className="min-h-screen grid-bg">
      <SiteNav />

      <section className="mx-auto max-w-4xl px-6 pt-16 pb-8 text-center">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] panel-soft px-3 py-1 text-xs muted mb-5">
            <Sparkles size={13} className="text-brand-400" /> AI-Powered Website Intelligence & Deep Audit
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.05]">
            Audit any website in <span className="bg-gradient-to-r from-brand-500 to-violet-500 bg-clip-text text-transparent">one click</span>
          </h1>
          <p className="mt-5 text-base md:text-lg muted max-w-2xl mx-auto">
            Enter a homepage URL. SiteLens crawls the site, detects technologies, and audits SEO, performance,
            accessibility, security & Shopify — then writes the agency report for you.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.5 }}
          className="panel mt-9 p-2.5 flex flex-col sm:flex-row items-stretch gap-2.5 max-w-2xl mx-auto"
        >
          <div className="flex items-center gap-2 flex-1 px-3">
            <Globe size={18} className="muted shrink-0" />
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && start()}
              placeholder="example.com"
              className="w-full bg-transparent outline-none py-2.5 text-[15px]"
            />
          </div>
          <button
            onClick={start} disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-violet-600 px-6 py-3 font-semibold text-white hover:opacity-90 transition disabled:opacity-60"
          >
            {loading ? 'Starting…' : <>Analyze <ArrowRight size={17} /></>}
          </button>
        </motion.div>

        <div className="flex items-center justify-center gap-5 mt-3 text-xs muted">
          <label className="flex items-center gap-1.5">
            Pages
            <input type="number" value={maxPages} min={5} max={300}
              onChange={(e) => setMaxPages(+e.target.value)}
              className="panel w-16 rounded-lg px-2 py-1 text-center" />
          </label>
          <label className="flex items-center gap-1.5">
            Depth
            <input type="number" value={maxDepth} min={1} max={6}
              onChange={(e) => setMaxDepth(+e.target.value)}
              className="panel w-14 rounded-lg px-2 py-1 text-center" />
          </label>
        </div>
        {error && <p className="text-red-500 text-sm mt-3">{error}</p>}
      </section>

      <section className="mx-auto max-w-6xl px-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
        {features.map((f, i) => (
          <motion.div key={f.title}
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.05 }}
            className="panel p-5 hover:-translate-y-1 transition">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-500/15 text-brand-400 mb-3">{f.icon}</div>
            <h3 className="font-semibold mb-1">{f.title}</h3>
            <p className="text-sm muted">{f.desc}</p>
          </motion.div>
        ))}
      </section>

      {recent.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 mt-12 mb-16">
          <h2 className="font-semibold mb-3 text-sm uppercase tracking-wide muted">Recent crawls</h2>
          <div className="panel divide-y divide-[var(--border)]">
            {recent.slice(0, 8).map((r) => (
              <button key={r.id} onClick={() => router.push(`/dashboard/${r.id}`)}
                className="w-full flex items-center justify-between px-5 py-3 hover-row text-left transition">
                <div className="flex items-center gap-3">
                  <Globe size={16} className="muted" />
                  <span className="font-medium">{r.domain}</span>
                  <span className="text-xs muted">{r.pages} pages</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs muted capitalize">{r.phase}</span>
                  {r.overall > 0 && <span className="font-bold text-sm" style={{ color: r.overall >= 75 ? '#12b76a' : r.overall >= 50 ? '#f79009' : '#f04438' }}>{r.overall}</span>}
                  <ArrowRight size={15} className="muted" />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      <SiteFooter />
    </main>
  );
}
