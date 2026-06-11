import type { CheerioAPI } from 'cheerio';
import type { ContactInfo } from '../types';

const SOCIAL_PATTERNS: { network: string; re: RegExp }[] = [
  { network: 'Facebook', re: /facebook\.com\/(?!sharer|share)[A-Za-z0-9_.\-/]+/i },
  { network: 'Instagram', re: /instagram\.com\/[A-Za-z0-9_.\-/]+/i },
  { network: 'X / Twitter', re: /(?:twitter|x)\.com\/(?!intent|share)[A-Za-z0-9_./]+/i },
  { network: 'LinkedIn', re: /linkedin\.com\/(company|in)\/[A-Za-z0-9_.\-/]+/i },
  { network: 'YouTube', re: /youtube\.com\/(channel|c|user|@)[A-Za-z0-9_.\-/]+/i },
  { network: 'TikTok', re: /tiktok\.com\/@[A-Za-z0-9_.\-]+/i },
  { network: 'Pinterest', re: /pinterest\.com\/[A-Za-z0-9_.\-/]+/i },
  { network: 'WhatsApp', re: /(?:wa\.me|api\.whatsapp\.com)\/[0-9A-Za-z?=&+]+/i },
];

const EMAIL_RE = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;
const PHONE_RE = /(?:\+?\d{1,3}[\s.\-]?)?(?:\(?\d{2,4}\)?[\s.\-]?){2,4}\d{2,4}/g;

export function extractContacts($: CheerioAPI, html: string, acc: ContactInfo): void {
  // Emails — prefer mailto links, then raw text.
  $('a[href^="mailto:"]').each((_, el) => {
    const email = ($(el).attr('href') || '').replace('mailto:', '').split('?')[0].trim();
    if (email && isEmail(email)) addUnique(acc.emails, email.toLowerCase());
  });
  (html.match(EMAIL_RE) || []).forEach((e) => {
    if (isEmail(e) && !/\.(png|jpg|jpeg|gif|webp|svg)$/i.test(e)) addUnique(acc.emails, e.toLowerCase());
  });

  // Phones from tel: links (most reliable).
  $('a[href^="tel:"]').each((_, el) => {
    const phone = ($(el).attr('href') || '').replace('tel:', '').trim();
    if (phone) addUnique(acc.phones, phone);
  });

  // Socials.
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href') || '';
    for (const sp of SOCIAL_PATTERNS) {
      if (sp.re.test(href)) {
        if (!acc.socials.some((s) => s.url === href)) {
          acc.socials.push({ network: sp.network, url: href });
        }
      }
    }
  });

  // Addresses — schema.org PostalAddress or <address> elements.
  $('address').each((_, el) => {
    const text = $(el).text().trim().replace(/\s+/g, ' ');
    if (text.length > 8 && text.length < 200) addUnique(acc.addresses, text);
  });
}

export function finalizeContacts(acc: ContactInfo): ContactInfo {
  return {
    emails: acc.emails.slice(0, 25),
    phones: acc.phones.slice(0, 25),
    addresses: acc.addresses.slice(0, 15),
    socials: dedupeSocials(acc.socials).slice(0, 30),
  };
}

function dedupeSocials(socials: { network: string; url: string }[]) {
  const seen = new Set<string>();
  return socials.filter((s) => {
    const key = s.network + '|' + s.url.replace(/\/$/, '');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function isEmail(s: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(s);
}

function addUnique(arr: string[], val: string) {
  if (!arr.includes(val)) arr.push(val);
}
