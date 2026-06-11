import type { CheerioAPI } from 'cheerio';
import type { SchemaRef } from '../types';

export function extractSchemas($: CheerioAPI): SchemaRef[] {
  const schemas: SchemaRef[] = [];

  // JSON-LD
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).contents().text();
    if (!raw.trim()) return;
    try {
      const parsed = JSON.parse(raw);
      const nodes = Array.isArray(parsed) ? parsed : parsed['@graph'] ? parsed['@graph'] : [parsed];
      for (const node of nodes) {
        const type = node && node['@type'];
        const typeStr = Array.isArray(type) ? type.join(', ') : type || 'Unknown';
        schemas.push({ type: typeStr, format: 'json-ld', valid: true });
      }
    } catch {
      schemas.push({ type: 'Invalid JSON-LD', format: 'json-ld', valid: false, raw: raw.slice(0, 200) });
    }
  });

  // Microdata
  const microTypes = new Set<string>();
  $('[itemscope][itemtype]').each((_, el) => {
    const itemtype = $(el).attr('itemtype') || '';
    const type = itemtype.split('/').pop() || itemtype;
    if (type) microTypes.add(type);
  });
  microTypes.forEach((type) => schemas.push({ type, format: 'microdata', valid: true }));

  // RDFa (lightweight)
  const rdfaTypes = new Set<string>();
  $('[typeof]').each((_, el) => {
    const t = $(el).attr('typeof');
    if (t) rdfaTypes.add(t);
  });
  rdfaTypes.forEach((type) => schemas.push({ type, format: 'rdfa', valid: true }));

  return schemas;
}
