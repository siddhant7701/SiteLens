'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Network, Cpu, Search, Gauge, Accessibility, ShieldCheck, ShoppingBag, FileCode2,
  Image as ImageIcon, Link2, Unlink, GitBranch, Newspaper, Tags, Braces, Crosshair,
  Contact, Sparkles, Download, LayoutDashboard, ArrowRight,
} from 'lucide-react';
import { SiteNav, SiteFooter } from '@/components/SiteNav';

const SECTIONS = [
  { icon: LayoutDashboard, title: 'Overview', desc: 'Overall health score, category scores, key stats, issue breakdown and an AI executive summary at a glance.' },
  { icon: Network, title: 'Full Site Crawl', desc: 'Every crawled page in a searchable, sortable table plus an expandable site-tree explorer. Click any page for a full drill-down.' },
  { icon: Cpu, title: 'Technologies', desc: 'BuiltWith-style fingerprinting: frameworks, CMS, CDNs, analytics, pixels, fonts, payment gateways, CRMs and Shopify apps grouped by category.' },
  { icon: Search, title: 'SEO Audit', desc: 'Missing/duplicate titles & descriptions, H1 analysis, canonicals, Open Graph/Twitter, thin content, orphan pages, sitemap & robots validation.' },
  { icon: Gauge, title: 'Performance', desc: 'Per-page load time, HTML weight, render-blocking scripts, lazy-loading, stylesheet count and slowest-page charts.' },
  { icon: Accessibility, title: 'Accessibility', desc: 'Missing alt text, lang attribute, viewport, and links without discernible text — with severity scoring.' },
  { icon: ShieldCheck, title: 'Security', desc: 'HTTPS, HSTS, CSP, X-Frame-Options, X-Content-Type-Options, Referrer/Permissions policy, cookies and mixed-content — graded A–F.' },
  { icon: ShoppingBag, title: 'Shopify Analysis', desc: 'Theme detection, app detection (reviews/payments/subscriptions/upsell), product & collection counts and CRO observations.' },
  { icon: FileCode2, title: 'Scripts & Assets', desc: 'Every external script with async/defer flags, render-blocking counts and stylesheet totals.' },
  { icon: ImageIcon, title: 'Images & Media', desc: 'All images with alt text, format distribution, lazy-loading and legacy-format detection.' },
  { icon: Link2, title: 'Internal Links', desc: 'Inbound/outbound link counts per page, link equity ranking, crawl depth and orphan-page detection.' },
  { icon: Unlink, title: 'Broken Links', desc: 'Validated internal & external links returning 4xx/5xx or no response, with the source page for each.' },
  { icon: GitBranch, title: 'Redirect Chains', desc: 'Full redirect hops with status codes and chain-length flags for slow multi-hop redirects.' },
  { icon: Newspaper, title: 'Blog Analysis', desc: 'Blog/article pages with word counts, heading structure, thin-content flags and SEO scores.' },
  { icon: Tags, title: 'Metadata Explorer', desc: 'Title/description lengths, Open Graph and canonical coverage across every page in one filterable view.' },
  { icon: Braces, title: 'Schema Markup', desc: 'JSON-LD, microdata and RDFa structured data with type breakdown and validity checks.' },
  { icon: Crosshair, title: 'Tracking Pixels', desc: 'Meta, TikTok, Google Ads, Pinterest, Snap, LinkedIn, Clarity, Hotjar and the full analytics/ad stack.' },
  { icon: Contact, title: 'Contact & Social', desc: 'Extracted emails, phone numbers, social profiles and postal addresses — ready for lead-gen.' },
  { icon: Sparkles, title: 'AI Recommendations', desc: 'Executive summary, prioritised fixes, CRO suggestions, growth opportunities, a client proposal and an agency pitch.' },
  { icon: Download, title: 'Export Center', desc: '13-sheet hyperlinked Excel workbook, CSV (pages/issues), full JSON and a shareable report link.' },
];

const PILLARS = [
  { title: 'Smart crawler engine', points: ['Queue-based recursive internal-link crawling', 'Priority crawling for products, collections, contact & about pages', 'Sitemap detection & robots.txt parsing', 'Crawl-depth control & duplicate avoidance', 'Redirect-chain tracking & broken-link validation', 'Concurrency-controlled, async background jobs'] },
  { title: 'Deep analysis', points: ['11 analyzers covering SEO, performance, a11y & security', 'BuiltWith-style technology fingerprinting (80+ signatures)', 'Shopify theme/app detection & CRO insights', 'Structured-data, metadata & schema validation', 'Per-page scoring with severity-ranked issues', 'Contact & social extraction for lead-gen'] },
  { title: 'Agency-grade output', points: ['Enterprise dashboard with 20 sections', 'Real-time crawl progress visualization', 'Searchable / sortable / filterable tables', 'Interactive charts & expandable site tree', 'AI proposal, pitch & growth opportunities', 'Multi-format exports + shareable links'] },
];

export default function FeaturesPage() {
  return (
    <main className="min-h-screen grid-bg">
      <SiteNav />
      <section className="mx-auto max-w-6xl px-6 pt-16 pb-10 text-center">
        <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
          className="text-4xl md:text-5xl font-extrabold tracking-tight">
          Everything inside <span className="bg-gradient-to-r from-brand-500 to-violet-500 bg-clip-text text-transparent">SiteLens</span>
        </motion.h1>
        <p className="mt-4 muted max-w-2xl mx-auto">
          One URL in. A complete website intelligence report out — across SEO, performance, accessibility,
          security, technologies, Shopify and AI strategy.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-6 grid md:grid-cols-3 gap-5">
        {PILLARS.map((p, i) => (
          <motion.div key={p.title} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            className="panel p-6">
            <h3 className="font-bold text-lg mb-3">{p.title}</h3>
            <ul className="space-y-2">
              {p.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2 text-sm muted">
                  <span className="text-brand-400 mt-0.5">›</span>{pt}
                </li>
              ))}
            </ul>
          </motion.div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-6 mt-16">
        <h2 className="text-2xl font-bold mb-2">The 20 dashboard sections</h2>
        <p className="muted mb-6">Every report opens into a full enterprise dashboard. Here's what each section gives you.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SECTIONS.map((s, i) => {
            const Icon = s.icon;
            return (
              <motion.div key={s.title} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: (i % 3) * 0.05 }}
                className="panel p-5">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-500/15 text-brand-400 mb-3">
                  <Icon size={18} />
                </div>
                <h3 className="font-semibold mb-1">{s.title}</h3>
                <p className="text-sm muted">{s.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 mt-20 text-center">
        <div className="panel p-10">
          <h2 className="text-2xl font-bold mb-2">Ready to audit a site?</h2>
          <p className="muted mb-5">Enter any homepage URL and watch the live crawl build a full report.</p>
          <Link href="/" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-violet-600 px-6 py-3 font-semibold text-white">
            Run a free audit <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
