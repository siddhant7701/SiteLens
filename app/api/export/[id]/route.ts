import { NextRequest, NextResponse } from 'next/server';
import { loadReport } from '@/lib/store';
import { buildExcel } from '@/lib/export/excel';
import { pagesCsv, issuesCsv } from '@/lib/export/csv';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const report = await loadReport(params.id);
  if (!report) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const format = new URL(req.url).searchParams.get('format') || 'json';
  const base = `sitelens-${report.domain.replace(/[^a-z0-9]/gi, '-')}`;

  if (format === 'xlsx') {
    const buf = await buildExcel(report);
    return new NextResponse(buf, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${base}.xlsx"`,
      },
    });
  }
  if (format === 'csv') {
    const which = new URL(req.url).searchParams.get('sheet') || 'pages';
    const csv = which === 'issues' ? issuesCsv(report) : pagesCsv(report);
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${base}-${which}.csv"`,
      },
    });
  }
  // Default: JSON
  return new NextResponse(JSON.stringify(report, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="${base}.json"`,
    },
  });
}
