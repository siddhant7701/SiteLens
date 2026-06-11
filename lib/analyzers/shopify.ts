import type { CheerioAPI } from 'cheerio';
import type { ShopifyReport, PageRecord, Issue } from '../types';

const APP_SIGS: { name: string; re: RegExp; kind?: 'payment' | 'review' | 'subscription' }[] = [
  { name: 'Klaviyo', re: /klaviyo/i },
  { name: 'Judge.me', re: /judge\.me|jdgm/i, kind: 'review' },
  { name: 'Yotpo', re: /yotpo/i, kind: 'review' },
  { name: 'Loox', re: /loox\.io|looxReviews/i, kind: 'review' },
  { name: 'Stamped.io', re: /stamped\.io/i, kind: 'review' },
  { name: 'Okendo', re: /okendo/i, kind: 'review' },
  { name: 'Recharge', re: /rechargecdn|rechargepayments/i, kind: 'subscription' },
  { name: 'Bold Subscriptions', re: /boldapps|bold-subscriptions/i, kind: 'subscription' },
  { name: 'Seal Subscriptions', re: /seal-subscriptions|sealsubs/i, kind: 'subscription' },
  { name: 'Shop Pay', re: /shop_pay|shop\.app/i, kind: 'payment' },
  { name: 'Afterpay', re: /afterpay/i, kind: 'payment' },
  { name: 'Klarna', re: /klarna/i, kind: 'payment' },
  { name: 'PayPal', re: /paypalobjects|paypal\.com\/sdk/i, kind: 'payment' },
  { name: 'Gorgias', re: /gorgias/i },
  { name: 'Tidio', re: /tidio/i },
  { name: 'PageFly', re: /pagefly/i },
  { name: 'GemPages', re: /gempages/i },
  { name: 'Privy', re: /privy/i },
  { name: 'Smile.io', re: /smile\.io/i },
  { name: 'Tapcart', re: /tapcart/i },
  { name: 'ReConvert', re: /reconvert/i },
  { name: 'Vitals', re: /vitals\.co|appvitals/i },
];

export function detectShopifyOnPage(
  $: CheerioAPI,
  html: string,
  report: ShopifyReport,
): void {
  const isShopify = /cdn\.shopify\.com|Shopify\.theme|myshopify\.com/i.test(html);
  if (isShopify) report.isShopify = true;

  // Theme detection from Shopify.theme = {...}
  const themeMatch = html.match(/Shopify\.theme\s*=\s*\{[^}]*"name":"([^"]+)"[^}]*"id":(\d+)/);
  if (themeMatch) {
    report.theme = report.theme || themeMatch[1];
    report.themeId = report.themeId || themeMatch[2];
  } else {
    const nameMatch = html.match(/"theme_name":"([^"]+)"/) || html.match(/theme_name=([^&"]+)/);
    if (nameMatch && !report.theme) report.theme = decodeURIComponent(nameMatch[1]);
  }

  for (const app of APP_SIGS) {
    if (app.re.test(html)) {
      addUnique(report.apps, app.name);
      if (app.kind === 'payment') addUnique(report.paymentApps, app.name);
      if (app.kind === 'review') addUnique(report.reviewApps, app.name);
      if (app.kind === 'subscription') addUnique(report.subscriptionApps, app.name);
    }
  }

  if (/\/cart/i.test(html) || $('form[action="/cart/add"]').length > 0) {
    report.cartDetected = true;
  }
}

export function finalizeShopify(report: ShopifyReport, pages: PageRecord[]): ShopifyReport {
  report.productPages = pages.filter((p) => p.category === 'product').length;
  report.collectionPages = pages.filter((p) => p.category === 'collection').length;

  const obs: Issue[] = [];
  if (report.isShopify) {
    if (report.reviewApps.length === 0) {
      obs.push(issue('shopify', 'high', 'No review app detected', 'Social proof drives conversion. No review app (Judge.me, Loox, Yotpo) was found.', 'Install a review app and display star ratings on product pages and collections.'));
    }
    if (report.productPages > 0 && report.subscriptionApps.length === 0) {
      obs.push(issue('shopify', 'low', 'No subscription app', 'No subscription/recurring-order app detected — a potential recurring-revenue opportunity for suitable products.', 'Evaluate Recharge or Shopify Subscriptions if products are consumable/replenishable.'));
    }
    const upsell = report.apps.some((a) => /reconvert|vitals|bold|zipify/i.test(a));
    if (!upsell) {
      obs.push(issue('shopify', 'medium', 'No upsell / cross-sell app', 'No post-purchase upsell or cart cross-sell app detected.', 'Add a cart/checkout upsell app to lift average order value.'));
    }
    if (report.productPages === 0) {
      obs.push(issue('shopify', 'info', 'No product pages crawled', 'The crawl did not reach product pages within the configured depth/limit.', 'Increase crawl depth/limit or ensure products are linked from collections.'));
    }
  }
  report.observations = obs;
  return report;
}

export function emptyShopify(): ShopifyReport {
  return {
    isShopify: false,
    theme: null,
    themeId: null,
    apps: [],
    paymentApps: [],
    reviewApps: [],
    subscriptionApps: [],
    productPages: 0,
    collectionPages: 0,
    cartDetected: false,
    observations: [],
  };
}

function issue(category: Issue['category'], severity: Issue['severity'], title: string, detail: string, recommendation?: string): Issue {
  return { id: `${category}-${title}`.replace(/\s+/g, '-').toLowerCase(), category, severity, title, detail, recommendation };
}

function addUnique(arr: string[], v: string) {
  if (!arr.includes(v)) arr.push(v);
}
