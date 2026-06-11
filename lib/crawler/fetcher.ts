// Resilient HTTP fetcher with redirect-chain tracking and timeout.
export interface FetchResult {
  finalUrl: string;
  status: number;
  statusText: string;
  contentType: string;
  headers: Record<string, string>;
  setCookies: string[];
  body: string;
  bytes: number;
  loadMs: number;
  redirectChain: { from: string; to: string; status: number }[];
  error?: string;
}

const UA =
  'Mozilla/5.0 (compatible; SiteLensBot/1.0; +https://sitelens.app/bot) AppleWebKit/537.36';

export async function fetchPage(url: string, timeoutMs = 15000): Promise<FetchResult> {
  const start = Date.now();
  const redirectChain: { from: string; to: string; status: number }[] = [];
  let current = url;
  const headersOut: Record<string, string> = {};
  const setCookies: string[] = [];

  try {
    // Manual redirect handling to capture the chain (max 8 hops).
    let response: Response | null = null;
    for (let i = 0; i < 8; i++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const res = await fetch(current, {
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': UA,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      }).finally(() => clearTimeout(timer));

      if ([301, 302, 303, 307, 308].includes(res.status)) {
        const loc = res.headers.get('location');
        if (!loc) {
          response = res;
          break;
        }
        const next = new URL(loc, current).toString();
        redirectChain.push({ from: current, to: next, status: res.status });
        current = next;
        continue;
      }
      response = res;
      break;
    }

    if (!response) throw new Error('Too many redirects');

    response.headers.forEach((value, key) => {
      headersOut[key.toLowerCase()] = value;
    });
    // Capture Set-Cookie (Node exposes getSetCookie on undici headers).
    const anyHeaders = response.headers as unknown as { getSetCookie?: () => string[] };
    if (typeof anyHeaders.getSetCookie === 'function') {
      setCookies.push(...anyHeaders.getSetCookie());
    } else if (headersOut['set-cookie']) {
      setCookies.push(headersOut['set-cookie']);
    }

    const contentType = response.headers.get('content-type') || '';
    let body = '';
    // Only download the body for HTML/text/xml resources.
    if (/text\/html|application\/xhtml|text\/plain|xml/i.test(contentType) || contentType === '') {
      body = await response.text();
    }

    return {
      finalUrl: current,
      status: response.status,
      statusText: response.statusText,
      contentType,
      headers: headersOut,
      setCookies,
      body,
      bytes: Buffer.byteLength(body),
      loadMs: Date.now() - start,
      redirectChain,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      finalUrl: current,
      status: 0,
      statusText: 'Fetch Error',
      contentType: '',
      headers: headersOut,
      setCookies,
      body: '',
      bytes: 0,
      loadMs: Date.now() - start,
      redirectChain,
      error: message,
    };
  }
}

// Lightweight HEAD/GET status check for link validation.
export async function checkStatus(url: string, timeoutMs = 10000): Promise<number> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': UA },
    }).finally(() => clearTimeout(timer));
    // Some servers reject HEAD — fall back to a ranged GET.
    if (res.status === 405 || res.status === 501) {
      const controller2 = new AbortController();
      const timer2 = setTimeout(() => controller2.abort(), timeoutMs);
      const res2 = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller2.signal,
        headers: { 'User-Agent': UA, Range: 'bytes=0-0' },
      }).finally(() => clearTimeout(timer2));
      return res2.status;
    }
    return res.status;
  } catch {
    return 0;
  }
}
