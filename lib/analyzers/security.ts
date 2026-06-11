import type { SecurityReport } from '../types';

export function analyzeSecurity(
  startUrl: string,
  headers: Record<string, string>,
  setCookieHeaders: string[],
  html: string,
): SecurityReport {
  const https = startUrl.startsWith('https://');
  const h = (name: string) => headers[name.toLowerCase()];

  const hsts = !!h('strict-transport-security');
  const csp = !!h('content-security-policy');
  const xFrameOptions = !!h('x-frame-options');
  const xContentTypeOptions = /nosniff/i.test(h('x-content-type-options') || '');
  const referrerPolicy = !!h('referrer-policy');
  const permissionsPolicy = !!h('permissions-policy') || !!h('feature-policy');

  // Mixed content: http:// resources on an https page.
  const mixedContent: string[] = [];
  if (https) {
    const re = /(?:src|href)=["'](http:\/\/[^"']+)["']/gi;
    let m: RegExpExecArray | null;
    const seen = new Set<string>();
    while ((m = re.exec(html)) && mixedContent.length < 25) {
      if (!seen.has(m[1])) {
        seen.add(m[1]);
        mixedContent.push(m[1]);
      }
    }
  }

  const cookies = setCookieHeaders.map((c) => {
    const name = c.split('=')[0].trim();
    const sameSiteMatch = c.match(/samesite=([^;]+)/i);
    return {
      name,
      secure: /;\s*secure/i.test(c),
      httpOnly: /;\s*httponly/i.test(c),
      sameSite: sameSiteMatch ? sameSiteMatch[1].trim() : null,
    };
  });

  // Grade: start at A, deduct for missing protections.
  let points = 0;
  if (https) points += 2;
  if (hsts) points += 1;
  if (csp) points += 2;
  if (xFrameOptions) points += 1;
  if (xContentTypeOptions) points += 1;
  if (referrerPolicy) points += 1;
  if (permissionsPolicy) points += 1;
  if (mixedContent.length === 0 && https) points += 1;
  const grade = points >= 9 ? 'A' : points >= 7 ? 'B' : points >= 5 ? 'C' : points >= 3 ? 'D' : 'F';

  return {
    https,
    hsts,
    csp,
    xFrameOptions,
    xContentTypeOptions,
    referrerPolicy,
    permissionsPolicy,
    mixedContent,
    cookies,
    headers,
    grade,
  };
}
