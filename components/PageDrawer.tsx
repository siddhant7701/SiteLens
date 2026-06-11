'use client';
import { createContext, useContext, useState, useCallback } from 'react';
import type { PageRecord, CrawlReport } from '@/lib/types';
import { PageDetail } from './SiteTree';

interface DrawerCtx {
  open: (page: PageRecord) => void;
  // Open by URL — convenience for sections that only hold a URL string.
  openUrl: (url: string) => void;
}

const Ctx = createContext<DrawerCtx>({ open: () => {}, openUrl: () => {} });

export function usePageDrawer() {
  return useContext(Ctx);
}

// Provides one shared page-detail drawer so any table row across any section can
// drill into a page. Lives at the dashboard level.
export function PageDrawerProvider({ report, children }: { report: CrawlReport; children: React.ReactNode }) {
  const [page, setPage] = useState<PageRecord | null>(null);

  const open = useCallback((p: PageRecord) => setPage(p), []);
  const openUrl = useCallback(
    (url: string) => {
      const norm = url.replace(/\/$/, '');
      const match =
        report.pages.find((p) => p.url === url) ||
        report.pages.find((p) => p.url.replace(/\/$/, '') === norm);
      if (match) setPage(match);
    },
    [report.pages],
  );

  return (
    <Ctx.Provider value={{ open, openUrl }}>
      {children}
      {page && <PageDetail page={page} onClose={() => setPage(null)} />}
    </Ctx.Provider>
  );
}
