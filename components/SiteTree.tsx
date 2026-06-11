'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, FileText, Folder, ExternalLink } from 'lucide-react';
import clsx from 'clsx';
import type { PageRecord } from '@/lib/types';

interface TreeNode {
  name: string;
  path: string;
  children: Map<string, TreeNode>;
  page?: PageRecord;
}

function buildTree(pages: PageRecord[]): TreeNode {
  const root: TreeNode = { name: '/', path: '/', children: new Map() };
  for (const page of pages) {
    let segments: string[];
    try {
      segments = new URL(page.url).pathname.split('/').filter(Boolean);
    } catch {
      segments = [];
    }
    let node = root;
    let acc = '';
    if (segments.length === 0) { root.page = page; continue; }
    for (const seg of segments) {
      acc += '/' + seg;
      if (!node.children.has(seg)) node.children.set(seg, { name: seg, path: acc, children: new Map() });
      node = node.children.get(seg)!;
    }
    node.page = page;
  }
  return root;
}

function Node({ node, depth, onSelect }: { node: TreeNode; depth: number; onSelect: (p: PageRecord) => void }) {
  const [open, setOpen] = useState(depth < 1);
  const children = Array.from(node.children.values()).sort((a, b) => a.name.localeCompare(b.name));
  const hasChildren = children.length > 0;
  const status = node.page?.status;
  const statusColor = status === undefined ? '' : status >= 400 || status === 0 ? 'text-red-500' : status >= 300 ? 'text-amber-500' : 'text-emerald-500';

  return (
    <div>
      <div className="flex items-center gap-1 py-1 hover-row rounded-md px-1" style={{ paddingLeft: depth * 14 + 4 }}>
        {hasChildren ? (
          <button onClick={() => setOpen((o) => !o)} className="p-0.5">
            <ChevronRight size={14} className={clsx('transition muted', open && 'rotate-90')} />
          </button>
        ) : <span className="w-[18px]" />}
        {hasChildren ? <Folder size={14} className="text-brand-400 shrink-0" /> : <FileText size={14} className="muted shrink-0" />}
        <button
          onClick={() => node.page && onSelect(node.page)}
          className="flex items-center gap-2 text-sm truncate text-left flex-1 hover:text-brand-400"
          title={node.page?.url || node.path}
        >
          <span className="truncate">{node.name === '/' ? 'Home' : node.name}</span>
          {status !== undefined && <span className={clsx('text-[10px] font-mono', statusColor)}>{status}</span>}
        </button>
      </div>
      {open && children.map((c) => <Node key={c.path} node={c} depth={depth + 1} onSelect={onSelect} />)}
    </div>
  );
}

export function SiteTree({ pages, onSelect }: { pages: PageRecord[]; onSelect: (p: PageRecord) => void }) {
  const tree = useMemo(() => buildTree(pages), [pages]);
  return (
    <div className="max-h-[520px] overflow-auto pr-2">
      <Node node={tree} depth={0} onSelect={onSelect} />
    </div>
  );
}

export function PageDetail({ page, onClose }: { page: PageRecord; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}
      role="dialog" aria-modal="true" aria-label={`Page details: ${page.meta.title || page.path}`}>
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative panel glass w-full max-w-xl h-full overflow-auto p-6 rounded-l-2xl rounded-r-none" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h3 className="font-bold text-lg truncate">{page.meta.title || page.path}</h3>
            <a href={page.url} target="_blank" rel="noreferrer" className="text-xs text-brand-400 inline-flex items-center gap-1 break-all">
              {page.url} <ExternalLink size={11} />
            </a>
          </div>
          <button ref={closeRef} onClick={onClose} aria-label="Close details" className="panel px-3 py-1 rounded-lg text-sm shrink-0 focus:outline-none focus:ring-2 focus:ring-brand-500/50">Close</button>
        </div>
        <div className="grid grid-cols-4 gap-2 mb-4">
          {(['seo', 'perf', 'a11y', 'security'] as const).map((k) => (
            <div key={k} className="panel-soft p-2 text-center">
              <div className="text-lg font-bold" style={{ color: page.score[k] >= 75 ? '#12b76a' : page.score[k] >= 50 ? '#f79009' : '#f04438' }}>{page.score[k]}</div>
              <div className="text-[10px] uppercase muted">{k}</div>
            </div>
          ))}
        </div>
        <DetailRows page={page} />
        {page.issues.length > 0 && (
          <div className="mt-4">
            <h4 className="font-semibold text-sm mb-2">Issues ({page.issues.length})</h4>
            <div className="space-y-2">
              {page.issues.map((i) => (
                <div key={i.id} className="panel-soft p-2.5">
                  <div className="flex items-center gap-2">
                    <span className={clsx('text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded',
                      i.severity === 'critical' || i.severity === 'high' ? 'text-red-500 bg-red-500/10' :
                      i.severity === 'medium' ? 'text-amber-500 bg-amber-500/10' : 'text-slate-400 bg-slate-500/10')}>{i.severity}</span>
                    <span className="text-sm font-medium">{i.title}</span>
                  </div>
                  <p className="text-xs muted mt-1">{i.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DetailRows({ page }: { page: PageRecord }) {
  const rows: [string, React.ReactNode][] = [
    ['Status', `${page.status} ${page.statusText}`],
    ['Category', page.category],
    ['Depth', page.depth],
    ['Load time', `${page.loadMs} ms`],
    ['HTML size', `${Math.round(page.bytes / 1024)} KB`],
    ['Word count', page.meta.wordCount],
    ['Description', page.meta.description || '—'],
    ['Canonical', page.meta.canonical || '—'],
    ['H1', page.meta.h1.join(' · ') || '—'],
    ['Links', `${page.links.length} (${page.links.filter((l) => l.external).length} external)`],
    ['Images', `${page.images.length} (${page.images.filter((i) => !i.alt).length} no alt)`],
    ['Scripts', page.scripts.length],
    ['Schemas', page.schemas.map((s) => s.type).join(', ') || '—'],
    ['Pixels', page.pixels.join(', ') || '—'],
    ['Technologies', page.technologies.join(', ') || '—'],
  ];
  return (
    <div className="panel-soft divide-y divide-[var(--border)] rounded-xl overflow-hidden">
      {rows.map(([k, v]) => (
        <div key={k} className="flex gap-3 px-3 py-2 text-sm">
          <span className="muted w-32 shrink-0">{k}</span>
          <span className="break-words min-w-0">{v}</span>
        </div>
      ))}
    </div>
  );
}
