import { fetchPage } from './fetcher';

export interface RobotsData {
  found: boolean;
  content: string | null;
  sitemaps: string[];
  disallow: string[];
}

export async function fetchRobots(origin: string): Promise<RobotsData> {
  const url = new URL('/robots.txt', origin).toString();
  const res = await fetchPage(url, 8000);
  if (res.status !== 200 || !res.body) {
    return { found: false, content: null, sitemaps: [], disallow: [] };
  }
  const sitemaps: string[] = [];
  const disallow: string[] = [];
  let appliesToUs = true; // track whether current block targets * or our UA
  for (const line of res.body.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const [rawKey, ...rest] = trimmed.split(':');
    const key = rawKey.trim().toLowerCase();
    const value = rest.join(':').trim();
    if (key === 'sitemap') sitemaps.push(value);
    else if (key === 'user-agent') appliesToUs = value === '*' || /sitelens/i.test(value);
    else if (key === 'disallow' && appliesToUs && value) disallow.push(value);
  }
  return { found: true, content: res.body, sitemaps, disallow };
}

export function isAllowed(path: string, disallow: string[]): boolean {
  for (const rule of disallow) {
    if (rule === '/') return false;
    if (path.startsWith(rule)) return false;
  }
  return true;
}

export interface SitemapData {
  found: boolean;
  url: string | null;
  urls: string[];
}

export async function fetchSitemap(origin: string, hints: string[]): Promise<SitemapData> {
  const candidates = [
    ...hints,
    new URL('/sitemap.xml', origin).toString(),
    new URL('/sitemap_index.xml', origin).toString(),
  ];
  const seen = new Set<string>();
  const urls: string[] = [];
  let foundUrl: string | null = null;

  for (const candidate of candidates) {
    if (seen.has(candidate)) continue;
    seen.add(candidate);
    const res = await fetchPage(candidate, 8000);
    if (res.status !== 200 || !res.body) continue;
    foundUrl = foundUrl || candidate;

    // Sitemap index → fetch first few child sitemaps.
    const childMaps = matchAll(res.body, /<sitemap>[\s\S]*?<loc>([^<]+)<\/loc>/gi);
    if (childMaps.length) {
      for (const child of childMaps.slice(0, 5)) {
        if (seen.has(child)) continue;
        seen.add(child);
        const childRes = await fetchPage(child.trim(), 8000);
        if (childRes.status === 200) {
          urls.push(...matchAll(childRes.body, /<url>[\s\S]*?<loc>([^<]+)<\/loc>/gi));
        }
      }
    } else {
      urls.push(...matchAll(res.body, /<loc>([^<]+)<\/loc>/gi));
    }
    if (urls.length) break;
  }

  return {
    found: !!foundUrl,
    url: foundUrl,
    urls: Array.from(new Set(urls.map((u) => u.trim()))).slice(0, 500),
  };
}

function matchAll(text: string, re: RegExp): string[] {
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.push(m[1]);
  return out;
}
