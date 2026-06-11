import { NextRequest, NextResponse } from 'next/server';
import { startCrawlJob, buildConfig } from '@/lib/runner';
import { listReports } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    /* empty body */
  }
  const url = typeof body.url === 'string' ? body.url : '';
  if (!url) return NextResponse.json({ error: 'Missing url' }, { status: 400 });

  try {
    const config = buildConfig(url, {
      maxPages: num(body.maxPages),
      maxDepth: num(body.maxDepth),
      concurrency: num(body.concurrency),
      respectRobots: typeof body.respectRobots === 'boolean' ? body.respectRobots : undefined,
    });
    const report = startCrawlJob(config);
    return NextResponse.json({ id: report.id, domain: report.domain, config });
  } catch (err) {
    return NextResponse.json(
      { error: 'Invalid URL: ' + (err instanceof Error ? err.message : String(err)) },
      { status: 400 },
    );
  }
}

export async function GET() {
  const reports = await listReports();
  return NextResponse.json({ reports });
}

function num(v: unknown): number | undefined {
  return typeof v === 'number' ? v : undefined;
}
