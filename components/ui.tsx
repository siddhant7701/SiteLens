'use client';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import type { Severity } from '@/lib/types';

export function scoreColor(n: number): string {
  if (n >= 90) return '#12b76a';
  if (n >= 75) return '#66c61c';
  if (n >= 50) return '#f79009';
  return '#f04438';
}

export function ScoreRing({ value, size = 84, label }: { value: number; size?: number; label?: string }) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;
  const color = scoreColor(value);
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--border)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none"
          strokeLinecap="round" strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-xl font-bold" style={{ color }}>{value}</span>
        {label && <span className="text-[10px] muted uppercase tracking-wide">{label}</span>}
      </div>
    </div>
  );
}

const SEV_STYLES: Record<Severity, string> = {
  critical: 'bg-red-500/15 text-red-500 border-red-500/30',
  high: 'bg-orange-500/15 text-orange-500 border-orange-500/30',
  medium: 'bg-amber-400/15 text-amber-500 border-amber-400/30',
  low: 'bg-slate-400/15 text-slate-400 border-slate-400/30',
  info: 'bg-sky-400/15 text-sky-400 border-sky-400/30',
};

export function SevBadge({ severity }: { severity: Severity }) {
  return (
    <span className={clsx('inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide', SEV_STYLES[severity])}>
      {severity}
    </span>
  );
}

export function Badge({ children, tone = 'default' }: { children: React.ReactNode; tone?: 'default' | 'brand' | 'green' | 'red' }) {
  const tones = {
    default: 'bg-slate-500/10 text-[var(--muted)] border-[var(--border)]',
    brand: 'bg-brand-500/15 text-brand-400 border-brand-500/30',
    green: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
    red: 'bg-red-500/15 text-red-500 border-red-500/30',
  };
  return <span className={clsx('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>;
}

export function StatCard({ label, value, sub, icon, delay = 0, onClick }: { label: string; value: React.ReactNode; sub?: string; icon?: React.ReactNode; delay?: number; onClick?: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.4 }}
      {...(onClick ? {
        role: 'button', tabIndex: 0, 'aria-label': `${label}: view section`,
        onClick,
        onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } },
      } : {})}
      className={clsx('panel p-4 flex flex-col gap-1', onClick && 'cursor-pointer hover:-translate-y-0.5 transition focus:outline-none focus:ring-2 focus:ring-brand-500/50')}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wide muted">{label}</span>
        {icon && <span className="text-brand-400">{icon}</span>}
      </div>
      <span className="text-2xl font-bold">{value}</span>
      {sub && <span className="text-xs muted">{sub}</span>}
    </motion.div>
  );
}

export function Card({ title, action, children, className }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={clsx('panel p-5', className)}>
      {(title || action) && (
        <div className="flex items-center justify-between mb-4">
          {title && <h3 className="font-semibold text-[15px]">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function ProgressBar({ value, color }: { value: number; color?: string }) {
  return (
    <div className="h-2 w-full rounded-full bg-[var(--border)] overflow-hidden">
      <motion.div className="h-full rounded-full" style={{ background: color || 'var(--text)' }}
        initial={{ width: 0 }} animate={{ width: `${Math.min(100, value)}%` }} transition={{ duration: 0.7 }} />
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-4xl mb-3">🗂️</div>
      <p className="font-medium">{title}</p>
      {hint && <p className="text-sm muted mt-1">{hint}</p>}
    </div>
  );
}
