'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Layers, Moon, Sun, Github } from 'lucide-react';
import clsx from 'clsx';
import { useTheme } from './theme';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/features', label: 'Features' },
  { href: '/how-to-use', label: 'How to use' },
  { href: '/faq', label: 'FAQ' },
];

export function SiteNav() {
  const { theme, toggle } = useTheme();
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 glass border-b border-[var(--border)]">
      <div className="mx-auto max-w-6xl flex items-center justify-between px-5 md:px-8 h-16">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white">
            <Layers size={19} />
          </div>
          <span className="text-lg font-bold tracking-tight">SiteLens</span>
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}
              className={clsx('px-3 py-2 rounded-lg text-sm transition',
                pathname === l.href ? 'text-brand-400 font-medium' : 'muted hover:text-[var(--text)]')}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/" className="hidden sm:inline-flex items-center rounded-xl bg-gradient-to-r from-brand-500 to-violet-600 px-4 py-2 text-sm font-medium text-white">
            New audit
          </Link>
          <button onClick={toggle} className="panel grid h-10 w-10 place-items-center rounded-xl">
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border)] mt-20">
      <div className="mx-auto max-w-6xl px-5 md:px-8 py-10 grid sm:grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-600 text-white">
              <Layers size={15} />
            </div>
            <span className="font-bold">SiteLens</span>
          </div>
          <p className="muted text-xs leading-relaxed">AI-powered website intelligence & deep audit platform for agencies, Shopify devs and SEO teams.</p>
        </div>
        <div>
          <h4 className="font-semibold mb-2 text-xs uppercase tracking-wide muted">Product</h4>
          <ul className="space-y-1.5">
            <li><Link href="/features" className="muted hover:text-[var(--text)]">Features</Link></li>
            <li><Link href="/how-to-use" className="muted hover:text-[var(--text)]">How to use</Link></li>
            <li><Link href="/faq" className="muted hover:text-[var(--text)]">FAQ</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-2 text-xs uppercase tracking-wide muted">Audits</h4>
          <ul className="space-y-1.5 muted">
            <li>SEO & Metadata</li>
            <li>Performance</li>
            <li>Security</li>
            <li>Shopify & CRO</li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-2 text-xs uppercase tracking-wide muted">Start</h4>
          <ul className="space-y-1.5">
            <li><Link href="/" className="text-brand-400 hover:underline">Run a free audit →</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[var(--border)] py-5 text-center text-xs muted">
        SiteLens · Next.js · Modular crawler engine · Runs the heuristic AI engine offline (set OPENAI_API_KEY for GPT)
      </div>
    </footer>
  );
}
