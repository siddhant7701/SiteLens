'use client';
import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ArrowRight } from 'lucide-react';
import { SiteNav, SiteFooter } from '@/components/SiteNav';

const FAQS = [
  { q: 'What does SiteLens do?', a: 'You enter one homepage URL and SiteLens intelligently crawls the site, then audits SEO, performance, accessibility, security, technologies, Shopify setup, tracking pixels, schema, links, images and metadata — and writes AI recommendations, a client proposal and an agency pitch.' },
  { q: 'Do I need a database or any backend setup?', a: 'No. The crawler, API and dashboard all run inside a single Next.js app, and reports are saved to disk as JSON. Just run npm install and npm run dev. A database and queue are only needed if you want to scale to heavy, concurrent production crawling — and the code is already structured to swap them in.' },
  { q: 'Is an OpenAI key required?', a: 'No. SiteLens includes a built-in heuristic AI engine that generates the summary, prioritised recommendations, CRO ideas, growth opportunities, proposal and pitch at zero API cost. If you add an OPENAI_API_KEY, it uses GPT instead. Everything works either way.' },
  { q: 'How many pages does it crawl?', a: 'You control it. Set the page limit (5–300) and crawl depth (1–6) before starting. The crawler prioritises important pages — products, collections, contact, about — so the most valuable pages are covered first even within a small limit.' },
  { q: 'How accurate is the technology detection?', a: 'It uses a BuiltWith-style signature engine with 80+ rules across markup, script sources, HTTP headers, meta tags and cookies, each with a confidence score. It reliably detects frameworks, CMS, CDNs, analytics, pixels, fonts, payment gateways, CRMs and Shopify apps.' },
  { q: 'Does it render JavaScript-heavy sites?', a: 'By default it uses a fast HTTP fetcher, which covers most sites including server-rendered and Shopify storefronts. Full JS rendering via Playwright/Puppeteer is wired as a config flag (renderJs) and can be plugged into the fetcher for SPA-heavy sites.' },
  { q: 'Is it safe / will it overload the target site?', a: 'Crawling is concurrency-limited, respects robots.txt by default, skips binary assets, and caps external link validation. It behaves like a polite bot with a clear user-agent. Only crawl sites you own or have permission to audit.' },
  { q: 'What can I export?', a: 'A 13-sheet hyperlinked Excel workbook (pages, SEO, technologies, images, scripts, security, performance, blog, broken links, recommendations, Shopify, contacts), CSV exports for pages and issues, the full JSON report, and a shareable dashboard link.' },
  { q: 'Can I host this for my agency?', a: 'Yes. Build with npm run build and run with npm run start on any long-running Node host (VPS, Render, Railway, Fly.io, or a container). See the How to use page for hosting and production-storage guidance.' },
  { q: 'Who is it for?', a: 'Agencies running client audits, Shopify developers, SEO teams, performance/security reviewers, and B2B lead-generation workflows that need contact and tech-stack data.' },
];

function Item({ q, a, i }: { q: string; a: string; i: number }) {
  const [open, setOpen] = useState(i === 0);
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
      className="panel overflow-hidden">
      <button onClick={() => setOpen((o) => !o)} className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left">
        <span className="font-medium">{q}</span>
        <ChevronDown size={18} className={`muted transition shrink-0 ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}>
            <p className="px-5 pb-4 text-sm muted leading-relaxed">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function FaqPage() {
  return (
    <main className="min-h-screen grid-bg">
      <SiteNav />
      <section className="mx-auto max-w-3xl px-6 pt-16 pb-8 text-center">
        <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
          className="text-4xl md:text-5xl font-extrabold tracking-tight">
          Frequently asked <span className="bg-gradient-to-r from-brand-500 to-violet-500 bg-clip-text text-transparent">questions</span>
        </motion.h1>
        <p className="mt-4 muted">Everything you might wonder about running and hosting SiteLens.</p>
      </section>

      <section className="mx-auto max-w-3xl px-6 space-y-3">
        {FAQS.map((f, i) => <Item key={f.q} q={f.q} a={f.a} i={i} />)}
      </section>

      <section className="mx-auto max-w-3xl px-6 mt-16 text-center">
        <div className="panel p-10">
          <h2 className="text-2xl font-bold mb-2">Still curious? Just try it.</h2>
          <p className="muted mb-5">The fastest way to understand SiteLens is to run an audit.</p>
          <Link href="/" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-violet-600 px-6 py-3 font-semibold text-white">
            Run a free audit <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
