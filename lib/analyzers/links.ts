import type { CheerioAPI } from 'cheerio';
import type { LinkRef, ImageRef, ScriptRef, PageCategory } from '../types';

export function extractLinks($: CheerioAPI, baseUrl: string, host: string): LinkRef[] {
  const links: LinkRef[] = [];
  const seen = new Set<string>();
  $('a[href]').each((_, el) => {
    const rawHref = $(el).attr('href');
    if (!rawHref) return;
    const abs = resolve(rawHref, baseUrl);
    if (!abs) return;
    if (abs.startsWith('mailto:') || abs.startsWith('tel:') || abs.startsWith('javascript:')) return;
    const rel = $(el).attr('rel') || '';
    const text = $(el).text().trim().replace(/\s+/g, ' ').slice(0, 120);
    const external = !sameHost(abs, host);
    const key = abs + '|' + text;
    if (seen.has(key)) return;
    seen.add(key);
    links.push({
      href: abs,
      text,
      rel: rel || undefined,
      external,
      nofollow: /nofollow/i.test(rel),
    });
  });
  return links;
}

export function extractImages($: CheerioAPI, baseUrl: string): ImageRef[] {
  const images: ImageRef[] = [];
  $('img').each((_, el) => {
    const src = $(el).attr('src') || $(el).attr('data-src') || $(el).attr('data-srcset') || '';
    if (!src) return;
    const abs = resolve(src.split(' ')[0], baseUrl) || src;
    const alt = $(el).attr('alt');
    images.push({
      src: abs,
      alt: alt === undefined ? null : alt,
      width: numAttr($(el).attr('width')),
      height: numAttr($(el).attr('height')),
      loading: $(el).attr('loading') || null,
      format: extFormat(abs),
    });
  });
  return images;
}

export function extractScripts($: CheerioAPI, baseUrl: string): ScriptRef[] {
  const scripts: ScriptRef[] = [];
  $('script').each((_, el) => {
    const src = $(el).attr('src');
    const inline = !src;
    const abs = src ? resolve(src, baseUrl) : null;
    scripts.push({
      src: abs,
      async: $(el).attr('async') !== undefined,
      defer: $(el).attr('defer') !== undefined,
      inline,
      type: $(el).attr('type') || undefined,
      bytes: inline ? ($(el).html()?.length ?? 0) : undefined,
    });
  });
  return scripts;
}

export function extractStylesheets($: CheerioAPI, baseUrl: string): string[] {
  return $('link[rel="stylesheet"]')
    .map((_, el) => resolve($(el).attr('href') || '', baseUrl))
    .get()
    .filter(Boolean) as string[];
}

export function categorizeUrl(url: string): PageCategory {
  const p = safePath(url).toLowerCase();
  if (p === '/' || p === '' || p === '/index.html') return 'home';
  if (/\/products?\//.test(p)) return 'product';
  if (/\/collections?\//.test(p)) return 'collection';
  if (/\/(blogs?|news|articles?|posts?)\//.test(p)) return 'blog';
  if (/\/(about|our-story|team)/.test(p)) return 'about';
  if (/\/(contact|support|help)/.test(p)) return 'contact';
  if (/\/(cart|checkout)/.test(p)) return 'cart';
  if (/\/(policies|policy|terms|privacy|refund|shipping)/.test(p)) return 'policy';
  return 'page';
}

// Priority score for the crawl queue — higher crawls first.
export function priorityFor(url: string, depth: number): number {
  const cat = categorizeUrl(url);
  const base: Record<PageCategory, number> = {
    home: 100,
    product: 80,
    collection: 75,
    contact: 70,
    about: 65,
    blog: 55,
    cart: 50,
    policy: 20,
    page: 40,
  };
  return base[cat] - depth * 5;
}

export function resolve(href: string, base: string): string | null {
  try {
    return new URL(href, base).toString().replace(/#.*$/, '');
  } catch {
    return null;
  }
}

export function sameHost(url: string, host: string): boolean {
  try {
    return new URL(url).host.replace(/^www\./, '') === host.replace(/^www\./, '');
  } catch {
    return false;
  }
}

export function safePath(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

function numAttr(v?: string): number | null {
  if (!v) return null;
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
}

function extFormat(url: string): string {
  const m = url.toLowerCase().match(/\.(jpe?g|png|gif|webp|avif|svg|bmp|ico)(\?|$)/);
  return m ? m[1].replace('jpeg', 'jpg') : 'unknown';
}
