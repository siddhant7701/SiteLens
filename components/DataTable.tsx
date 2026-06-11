'use client';
import { useMemo, useState } from 'react';
import { Search, ChevronUp, ChevronDown, ArrowUpDown } from 'lucide-react';
import clsx from 'clsx';

export interface Column<T> {
  key: string;
  header: string;
  width?: string;
  render?: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number;
  searchable?: boolean;
  align?: 'left' | 'right' | 'center';
}

export function DataTable<T>({
  rows, columns, searchKeys, pageSize = 25, empty = 'No data', onRowClick, rowLabel,
}: {
  rows: T[];
  columns: Column<T>[];
  searchKeys?: (row: T) => string;
  pageSize?: number;
  empty?: string;
  onRowClick?: (row: T) => void;
  rowLabel?: (row: T) => string;
}) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    let r = rows;
    if (q.trim() && searchKeys) {
      const needle = q.toLowerCase();
      r = r.filter((row) => searchKeys(row).toLowerCase().includes(needle));
    }
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col?.sortValue) {
        r = [...r].sort((a, b) => {
          const av = col.sortValue!(a);
          const bv = col.sortValue!(b);
          if (av < bv) return sort.dir === 'asc' ? -1 : 1;
          if (av > bv) return sort.dir === 'asc' ? 1 : -1;
          return 0;
        });
      }
    }
    return r;
  }, [rows, q, sort, columns, searchKeys]);

  const pages = Math.ceil(filtered.length / pageSize);
  const view = filtered.slice(page * pageSize, page * pageSize + pageSize);

  const toggleSort = (key: string) => {
    setPage(0);
    setSort((s) => (s?.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
  };

  return (
    <div>
      {searchKeys && (
        <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
          <div className="flex items-center gap-2 panel-soft rounded-xl px-3 py-2 flex-1 min-w-[200px]">
            <Search size={15} className="muted" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }}
              aria-label="Search table" placeholder="Search…" className="bg-transparent outline-none text-sm w-full" />
          </div>
          <span className="text-xs muted">{filtered.length} rows</span>
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
        <table className="w-full text-sm" role="table">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--bg)]/40">
              {columns.map((c) => (
                <th key={c.key} style={{ width: c.width }}
                  className={clsx('px-3 py-2.5 font-semibold text-xs uppercase tracking-wide muted whitespace-nowrap',
                    c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left',
                    c.sortValue && 'cursor-pointer select-none hover:text-[var(--text)]')}
                  onClick={() => c.sortValue && toggleSort(c.key)}>
                  <span className="inline-flex items-center gap-1">
                    {c.header}
                    {c.sortValue && (sort?.key === c.key
                      ? (sort.dir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />)
                      : <ArrowUpDown size={11} className="opacity-40" />)}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.length === 0 && (
              <tr><td colSpan={columns.length} className="px-3 py-10 text-center muted">{empty}</td></tr>
            )}
            {view.map((row, i) => (
              <tr key={i}
                className={clsx('border-b border-[var(--border)] last:border-0 hover-row transition',
                  onRowClick && 'cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500/50')}
                {...(onRowClick
                  ? {
                      role: 'button',
                      tabIndex: 0,
                      'aria-label': rowLabel ? rowLabel(row) : 'View details',
                      onClick: () => onRowClick(row),
                      onKeyDown: (e: React.KeyboardEvent) => {
                        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onRowClick(row); }
                      },
                    }
                  : {})}>
                {columns.map((c) => (
                  <td key={c.key} className={clsx('px-3 py-2.5 align-top',
                    c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left')}>
                    {c.render ? c.render(row) : (row as Record<string, unknown>)[c.key] as React.ReactNode}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between mt-3 text-sm">
          <span className="muted text-xs">Page {page + 1} of {pages}</span>
          <div className="flex gap-2">
            <button disabled={page === 0} onClick={() => setPage((p) => p - 1)}
              className="panel px-3 py-1.5 rounded-lg disabled:opacity-40 text-xs">Prev</button>
            <button disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}
              className="panel px-3 py-1.5 rounded-lg disabled:opacity-40 text-xs">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
