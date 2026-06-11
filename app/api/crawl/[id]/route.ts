import { NextRequest, NextResponse } from 'next/server';
import { loadReport } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const report = await loadReport(params.id);
  if (!report) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const url = new URL(_req.url);
  // ?progress=1 returns only the lightweight progress payload for polling.
  if (url.searchParams.get('progress') === '1') {
    return NextResponse.json({
      id: report.id,
      domain: report.domain,
      progress: report.progress,
      scores: report.scores,
      stats: report.stats,
    });
  }
  return NextResponse.json(report);
}
