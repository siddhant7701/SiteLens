import type { CheerioAPI } from 'cheerio';
import type { Technology } from '../types';

interface Signature {
  name: string;
  category: string;
  icon?: string;
  html?: RegExp[];
  scriptSrc?: RegExp[];
  headers?: { name: string; pattern: RegExp }[];
  meta?: { name: string; pattern?: RegExp }[];
  cookies?: RegExp[];
}

// A curated, BuiltWith-style signature set. Confidence is heuristic.
const SIGNATURES: Signature[] = [
  // CMS / Platforms
  { name: 'Shopify', category: 'Ecommerce', html: [/cdn\.shopify\.com/i, /Shopify\.theme/i], headers: [{ name: 'x-shopid', pattern: /.+/ }, { name: 'powered-by', pattern: /shopify/i }] },
  { name: 'WordPress', category: 'CMS', html: [/wp-content/i, /wp-includes/i], meta: [{ name: 'generator', pattern: /WordPress/i }] },
  { name: 'WooCommerce', category: 'Ecommerce', html: [/woocommerce/i] },
  { name: 'Wix', category: 'CMS', html: [/static\.wixstatic\.com/i, /_wixCssStates/i] },
  { name: 'Squarespace', category: 'CMS', html: [/squarespace\.com/i, /static1\.squarespace/i] },
  { name: 'Webflow', category: 'CMS', html: [/webflow\.com/i, /data-wf-page/i] },
  { name: 'BigCommerce', category: 'Ecommerce', html: [/bigcommerce\.com/i] },
  { name: 'Magento', category: 'Ecommerce', html: [/mage\//i, /Magento_/i] },
  { name: 'Ghost', category: 'CMS', meta: [{ name: 'generator', pattern: /Ghost/i }] },
  { name: 'Drupal', category: 'CMS', meta: [{ name: 'generator', pattern: /Drupal/i }], html: [/sites\/default\/files/i] },
  { name: 'HubSpot CMS', category: 'CMS', html: [/hs-scripts\.com/i, /hubspot/i] },

  // JS Frameworks
  { name: 'React', category: 'JavaScript Framework', html: [/data-reactroot/i, /__NEXT_DATA__/i, /react(-dom)?(\.production)?\.min\.js/i] },
  { name: 'Next.js', category: 'Web Framework', html: [/__NEXT_DATA__/i, /\/_next\//i] },
  { name: 'Vue.js', category: 'JavaScript Framework', html: [/data-v-[0-9a-f]{8}/i, /vue(\.runtime)?(\.min)?\.js/i, /__VUE__/i] },
  { name: 'Nuxt', category: 'Web Framework', html: [/__NUXT__/i, /\/_nuxt\//i] },
  { name: 'Angular', category: 'JavaScript Framework', html: [/ng-version/i, /angular(\.min)?\.js/i] },
  { name: 'Svelte', category: 'JavaScript Framework', html: [/svelte-[0-9a-z]+/i] },
  { name: 'jQuery', category: 'JavaScript Library', scriptSrc: [/jquery(-\d|\.min)?\.js/i] },
  { name: 'Alpine.js', category: 'JavaScript Library', html: [/x-data=/i, /alpinejs/i] },
  { name: 'GSAP', category: 'JavaScript Library', scriptSrc: [/gsap(\.min)?\.js/i] },
  { name: 'Lodash', category: 'JavaScript Library', scriptSrc: [/lodash(\.min)?\.js/i] },
  { name: 'Swiper', category: 'JavaScript Library', scriptSrc: [/swiper/i] },

  // Analytics & Tracking
  { name: 'Google Analytics 4', category: 'Analytics', html: [/gtag\/js\?id=G-/i, /googletagmanager\.com\/gtag/i] },
  { name: 'Universal Analytics', category: 'Analytics', html: [/google-analytics\.com\/analytics\.js/i, /ga\('create'/i] },
  { name: 'Google Tag Manager', category: 'Tag Manager', html: [/googletagmanager\.com\/gtm\.js/i, /GTM-[A-Z0-9]+/] },
  { name: 'Meta Pixel', category: 'Advertising', html: [/connect\.facebook\.net\/.*fbevents\.js/i, /fbq\('init'/i] },
  { name: 'TikTok Pixel', category: 'Advertising', html: [/analytics\.tiktok\.com/i, /ttq\.load/i] },
  { name: 'Pinterest Tag', category: 'Advertising', html: [/s\.pinimg\.com\/ct/i, /pintrk/i] },
  { name: 'Snap Pixel', category: 'Advertising', html: [/sc-static\.net\/scevent/i] },
  { name: 'Hotjar', category: 'Analytics', html: [/static\.hotjar\.com/i, /hjid/i] },
  { name: 'Microsoft Clarity', category: 'Analytics', html: [/clarity\.ms/i] },
  { name: 'Klaviyo', category: 'Marketing', html: [/static\.klaviyo\.com/i, /klaviyo/i] },
  { name: 'Segment', category: 'Analytics', html: [/cdn\.segment\.com/i, /analytics\.track/i] },
  { name: 'Plausible', category: 'Analytics', html: [/plausible\.io\/js/i] },
  { name: 'Mixpanel', category: 'Analytics', html: [/cdn\.mxpnl\.com/i] },

  // CDN / Hosting
  { name: 'Cloudflare', category: 'CDN', headers: [{ name: 'server', pattern: /cloudflare/i }, { name: 'cf-ray', pattern: /.+/ }] },
  { name: 'Fastly', category: 'CDN', headers: [{ name: 'x-served-by', pattern: /cache-/i }, { name: 'x-fastly', pattern: /.+/ }] },
  { name: 'Amazon CloudFront', category: 'CDN', headers: [{ name: 'via', pattern: /cloudfront/i }, { name: 'x-amz-cf-id', pattern: /.+/ }] },
  { name: 'Vercel', category: 'Hosting', headers: [{ name: 'server', pattern: /vercel/i }, { name: 'x-vercel-id', pattern: /.+/ }] },
  { name: 'Netlify', category: 'Hosting', headers: [{ name: 'server', pattern: /netlify/i }] },
  { name: 'Nginx', category: 'Web Server', headers: [{ name: 'server', pattern: /nginx/i }] },
  { name: 'Apache', category: 'Web Server', headers: [{ name: 'server', pattern: /apache/i }] },

  // Fonts
  { name: 'Google Fonts', category: 'Font', html: [/fonts\.googleapis\.com/i, /fonts\.gstatic\.com/i] },
  { name: 'Font Awesome', category: 'Font', html: [/font-awesome/i, /fontawesome/i] },
  { name: 'Adobe Fonts (Typekit)', category: 'Font', html: [/use\.typekit\.net/i] },

  // Payment
  { name: 'Stripe', category: 'Payment', html: [/js\.stripe\.com/i] },
  { name: 'PayPal', category: 'Payment', html: [/paypal\.com\/sdk/i, /paypalobjects/i] },
  { name: 'Shop Pay', category: 'Payment', html: [/shop\.app/i, /shopify_pay/i] },
  { name: 'Klarna', category: 'Payment', html: [/klarna/i] },
  { name: 'Afterpay', category: 'Payment', html: [/afterpay/i] },

  // CRM / Marketing / Support
  { name: 'HubSpot', category: 'CRM', html: [/js\.hs-scripts\.com/i, /hs-analytics/i] },
  { name: 'Intercom', category: 'Live Chat', html: [/widget\.intercom\.io/i, /intercomSettings/i] },
  { name: 'Drift', category: 'Live Chat', html: [/js\.driftt\.com/i] },
  { name: 'Zendesk', category: 'Support', html: [/static\.zdassets\.com/i, /zendesk/i] },
  { name: 'Tawk.to', category: 'Live Chat', html: [/embed\.tawk\.to/i] },
  { name: 'Mailchimp', category: 'Marketing', html: [/chimpstatic\.com/i, /list-manage\.com/i] },
  { name: 'Gorgias', category: 'Support', html: [/gorgias/i] },
  { name: 'Yotpo', category: 'Reviews', html: [/yotpo/i] },
  { name: 'Judge.me', category: 'Reviews', html: [/judge\.me/i, /jdgm/i] },
  { name: 'Trustpilot', category: 'Reviews', html: [/trustpilot/i] },
  { name: 'Recharge', category: 'Subscriptions', html: [/rechargecdn|rechargepayments/i] },
];

export function detectTechnologies(
  $: CheerioAPI,
  html: string,
  headers: Record<string, string>,
  cookies: string[],
): Technology[] {
  const found = new Map<string, Technology>();
  const scriptSrcs = $('script[src]')
    .map((_, el) => $(el).attr('src') || '')
    .get();

  const add = (sig: Signature, confidence: number, evidence: string) => {
    const existing = found.get(sig.name);
    if (!existing || existing.confidence < confidence) {
      found.set(sig.name, {
        name: sig.name,
        category: sig.category,
        confidence,
        evidence,
        icon: sig.icon,
      });
    }
  };

  for (const sig of SIGNATURES) {
    if (sig.html) {
      for (const re of sig.html) {
        const m = html.match(re);
        if (m) add(sig, 0.9, `markup match: ${truncate(m[0])}`);
      }
    }
    if (sig.scriptSrc) {
      for (const re of sig.scriptSrc) {
        const hit = scriptSrcs.find((s) => re.test(s));
        if (hit) add(sig, 0.95, `script: ${truncate(hit)}`);
      }
    }
    if (sig.headers) {
      for (const h of sig.headers) {
        const val = headers[h.name.toLowerCase()];
        if (val && h.pattern.test(val)) add(sig, 1, `header ${h.name}: ${truncate(val)}`);
      }
    }
    if (sig.meta) {
      for (const m of sig.meta) {
        const content = $(`meta[name="${m.name}"]`).attr('content') || '';
        if (content && (!m.pattern || m.pattern.test(content))) {
          add(sig, 0.85, `meta ${m.name}: ${truncate(content)}`);
        }
      }
    }
    if (sig.cookies) {
      for (const re of sig.cookies) {
        const hit = cookies.find((c) => re.test(c));
        if (hit) add(sig, 0.8, `cookie: ${truncate(hit)}`);
      }
    }
  }

  return Array.from(found.values()).sort(
    (a, b) => b.confidence - a.confidence || a.category.localeCompare(b.category),
  );
}

function truncate(s: string, n = 60): string {
  return s.length > n ? s.slice(0, n) + '…' : s;
}

// Tracking pixels are a useful subset — surfaced separately in the UI.
const PIXEL_SIGS: { name: string; re: RegExp }[] = [
  { name: 'Meta Pixel', re: /fbevents\.js|fbq\(/i },
  { name: 'TikTok Pixel', re: /analytics\.tiktok\.com|ttq\./i },
  { name: 'Google Ads', re: /googleadservices|gtag\/js\?id=AW-/i },
  { name: 'Google Analytics', re: /gtag\/js\?id=G-|google-analytics\.com/i },
  { name: 'Pinterest Tag', re: /pintrk|s\.pinimg\.com\/ct/i },
  { name: 'Snap Pixel', re: /sc-static\.net\/scevent/i },
  { name: 'Twitter/X Pixel', re: /static\.ads-twitter\.com/i },
  { name: 'LinkedIn Insight', re: /snap\.licdn\.com/i },
  { name: 'Microsoft Clarity', re: /clarity\.ms/i },
  { name: 'Hotjar', re: /static\.hotjar\.com/i },
];

export function detectPixels(html: string): string[] {
  return PIXEL_SIGS.filter((p) => p.re.test(html)).map((p) => p.name);
}
