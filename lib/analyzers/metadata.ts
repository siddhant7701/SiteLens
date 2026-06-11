import type { CheerioAPI } from 'cheerio';
import type { PageMeta } from '../types';

export function extractMeta($: CheerioAPI): PageMeta {
  const title = textOrNull($('head > title').first().text());
  const description = $('meta[name="description"]').attr('content')?.trim() || null;
  const canonical = $('link[rel="canonical"]').attr('href')?.trim() || null;
  const robotsMeta = $('meta[name="robots"]').attr('content')?.trim() || null;
  const viewport = $('meta[name="viewport"]').attr('content')?.trim() || null;
  const charset =
    $('meta[charset]').attr('charset') ||
    parseCharset($('meta[http-equiv="Content-Type"]').attr('content')) ||
    null;
  const lang = $('html').attr('lang')?.trim() || null;

  const ogTags: Record<string, string> = {};
  $('meta[property^="og:"]').each((_, el) => {
    const prop = $(el).attr('property');
    const content = $(el).attr('content');
    if (prop && content) ogTags[prop] = content;
  });

  const twitterTags: Record<string, string> = {};
  $('meta[name^="twitter:"]').each((_, el) => {
    const name = $(el).attr('name');
    const content = $(el).attr('content');
    if (name && content) twitterTags[name] = content;
  });

  const h1 = $('h1')
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean);
  const h2 = $('h2')
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean);
  const h3Count = $('h3').length;

  const bodyText = $('body').clone().find('script, style, noscript').remove().end().text();
  const wordCount = bodyText.split(/\s+/).filter((w) => w.length > 1).length;

  return {
    title,
    titleLength: title?.length ?? 0,
    description,
    descriptionLength: description?.length ?? 0,
    canonical,
    robotsMeta,
    viewport,
    charset,
    lang,
    ogTags,
    twitterTags,
    h1,
    h2,
    h3Count,
    wordCount,
  };
}

function textOrNull(s: string): string | null {
  const t = s.trim();
  return t.length ? t : null;
}

function parseCharset(contentType?: string): string | null {
  if (!contentType) return null;
  const m = contentType.match(/charset=([^;]+)/i);
  return m ? m[1].trim() : null;
}
