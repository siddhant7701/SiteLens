'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  MousePointerClick, Radar, LayoutDashboard, FileDown, Server, Rocket, Terminal,
  KeyRound, Database, ArrowRight, CheckCircle2,
} from 'lucide-react';
import { SiteNav, SiteFooter } from '@/components/SiteNav';

const STEPS = [
  { icon: MousePointerClick, title: '1 · Enter a URL', desc: 'On the home page, type any homepage URL (e.g. example.com). Optionally tune the page limit and crawl depth, then click Analyze.' },
  { icon: Radar, title: '2 · Watch the live crawl', desc: 'SiteLens fetches robots.txt and the sitemap, then recursively crawls internal links with priority for products, collections, contact and about pages. A real-time progress bar shows pages crawled, queued and discovered.' },
  { icon: LayoutDashboard, title: '3 · Explore the report', desc: 'When the crawl finishes you land in the dashboard. Use the sidebar to move between all 20 sections — Overview, SEO, Performance, Security, Shopify, AI Recommendations and more.' },
  { icon: FileDown, title: '4 · Export & share', desc: 'Open the Export Center to download a 13-sheet Excel workbook, CSV, or full JSON — or copy a shareable report link for clients.' },
];

const code = (s: string) => (
  <pre className="panel-soft rounded-xl p-4 text-sm overflow-x-auto font-mono"><code>{s}</code></pre>
);

export default function HowToUsePage() {
  return (
    <main className="min-h-screen grid-bg">
      <SiteNav />

      <section className="mx-auto max-w-4xl px-6 pt-16 pb-8 text-center">
        <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
          className="text-4xl md:text-5xl font-extrabold tracking-tight">
          How to use <span className="bg-gradient-to-r from-brand-500 to-violet-500 bg-clip-text text-transparent">SiteLens</span>
        </motion.h1>
        <p className="mt-4 muted max-w-2xl mx-auto">From a single URL to a client-ready audit in four steps — plus everything you need to host it yourself.</p>
      </section>

      {/* Steps */}
      <section className="mx-auto max-w-4xl px-6 space-y-4">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.title} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.06 }}
              className="panel p-6 flex items-start gap-4">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shrink-0">
                <Icon size={22} />
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">{s.title}</h3>
                <p className="muted text-sm leading-relaxed">{s.desc}</p>
              </div>
            </motion.div>
          );
        })}
      </section>

      {/* Run locally */}
      <section className="mx-auto max-w-4xl px-6 mt-16">
        <div className="flex items-center gap-2 mb-4">
          <Terminal size={20} className="text-brand-400" />
          <h2 className="text-2xl font-bold">Run it locally</h2>
        </div>
        <p className="muted mb-4">SiteLens is a single Next.js app — the crawler, API and dashboard all run together. No database or external service is required to get started.</p>
        {code(`# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev

# 3. Open the app
http://localhost:3000`)}
        <div className="panel-soft p-4 mt-4 flex items-start gap-3 text-sm">
          <CheckCircle2 size={18} className="text-emerald-500 mt-0.5 shrink-0" />
          <p className="muted">Keep the terminal running while you use the app. Reports are saved to <span className="font-mono text-[var(--text)]">.data/reports</span> as JSON, so they persist across restarts.</p>
        </div>
      </section>

      {/* Optional AI */}
      <section className="mx-auto max-w-4xl px-6 mt-14">
        <div className="flex items-center gap-2 mb-4">
          <KeyRound size={20} className="text-brand-400" />
          <h2 className="text-2xl font-bold">Optional: GPT recommendations</h2>
        </div>
        <p className="muted mb-4">SiteLens ships with a built-in <b>heuristic AI engine</b> that writes the summary, recommendations, proposal and pitch with zero API cost. To use GPT instead, add an OpenAI key:</p>
        {code(`# .env  (copy from .env.example)
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini`)}
        <p className="muted text-sm mt-3">Restart the server after adding the key. Everything else works identically without it.</p>
      </section>

      {/* Hosting */}
      <section className="mx-auto max-w-4xl px-6 mt-14">
        <div className="flex items-center gap-2 mb-4">
          <Rocket size={20} className="text-brand-400" />
          <h2 className="text-2xl font-bold">Hosting & deployment</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="panel p-5">
            <div className="flex items-center gap-2 font-semibold mb-2"><Server size={16} className="text-brand-400" /> A long-running Node host</div>
            <p className="text-sm muted mb-3">The crawler runs as a background job and writes files, so deploy to a host that keeps a Node process alive: a VPS, Render, Railway, Fly.io, or a container.</p>
            {code(`npm run build
npm run start   # serves on $PORT`)}
          </div>
          <div className="panel p-5">
            <div className="flex items-center gap-2 font-semibold mb-2"><Database size={16} className="text-brand-400" /> Production storage</div>
            <p className="text-sm muted">For scale, swap the JSON store for a database and the in-process job for a queue worker. The code is already structured for it:</p>
            <ul className="text-sm muted mt-2 space-y-1.5">
              <li className="flex gap-2"><span className="text-brand-400">›</span><span><span className="font-mono text-[var(--text)]">lib/store.ts</span> → MongoDB / Postgres</span></li>
              <li className="flex gap-2"><span className="text-brand-400">›</span><span><span className="font-mono text-[var(--text)]">lib/runner.ts</span> → Redis + BullMQ worker</span></li>
              <li className="flex gap-2"><span className="text-brand-400">›</span><span><span className="font-mono text-[var(--text)]">lib/crawler/fetcher.ts</span> → add Playwright for JS rendering</span></li>
            </ul>
          </div>
        </div>
        <div className="panel-soft p-4 mt-4 text-sm muted">
          <b className="text-[var(--text)]">Note on serverless (e.g. Vercel):</b> the default build works, but long crawls can exceed serverless function timeouts and the local JSON store is ephemeral there. For heavy crawling, use a long-running host or move crawls to a queue worker + database as above.
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 mt-20 text-center">
        <div className="panel p-10">
          <h2 className="text-2xl font-bold mb-2">That's it — go audit something</h2>
          <p className="muted mb-5">Paste a URL and SiteLens does the rest.</p>
          <Link href="/" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-violet-600 px-6 py-3 font-semibold text-white">
            Start an audit <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
