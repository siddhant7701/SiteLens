// Shared domain types for the SiteLens crawl & audit engine.

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface Issue {
  id: string;
  category:
    | 'seo'
    | 'performance'
    | 'accessibility'
    | 'security'
    | 'links'
    | 'images'
    | 'shopify'
    | 'metadata'
    | 'schema';
  severity: Severity;
  title: string;
  detail: string;
  url?: string;
  recommendation?: string;
}

export interface LinkRef {
  href: string;
  text: string;
  rel?: string;
  external: boolean;
  nofollow: boolean;
}

export interface ImageRef {
  src: string;
  alt: string | null;
  width?: number | null;
  height?: number | null;
  loading?: string | null;
  bytes?: number | null;
  format?: string;
}

export interface PageMeta {
  title: string | null;
  titleLength: number;
  description: string | null;
  descriptionLength: number;
  canonical: string | null;
  robotsMeta: string | null;
  viewport: string | null;
  charset: string | null;
  lang: string | null;
  ogTags: Record<string, string>;
  twitterTags: Record<string, string>;
  h1: string[];
  h2: string[];
  h3Count: number;
  wordCount: number;
}

export interface PageRecord {
  url: string;
  path: string;
  depth: number;
  status: number;
  statusText: string;
  contentType: string;
  fetchedAt: string;
  loadMs: number;
  bytes: number;
  redirectChain: { from: string; to: string; status: number }[];
  meta: PageMeta;
  links: LinkRef[];
  images: ImageRef[];
  scripts: ScriptRef[];
  stylesheets: string[];
  schemas: SchemaRef[];
  pixels: string[];
  technologies: string[];
  category: PageCategory;
  issues: Issue[];
  score: { seo: number; perf: number; a11y: number; security: number };
  error?: string;
}

export type PageCategory =
  | 'home'
  | 'product'
  | 'collection'
  | 'blog'
  | 'about'
  | 'contact'
  | 'cart'
  | 'policy'
  | 'page';

export interface ScriptRef {
  src: string | null;
  async: boolean;
  defer: boolean;
  inline: boolean;
  bytes?: number;
  type?: string;
}

export interface SchemaRef {
  type: string;
  format: 'json-ld' | 'microdata' | 'rdfa';
  valid: boolean;
  raw?: string;
}

export interface Technology {
  name: string;
  category: string;
  confidence: number;
  evidence: string;
  icon?: string;
}

export interface ContactInfo {
  emails: string[];
  phones: string[];
  addresses: string[];
  socials: { network: string; url: string }[];
}

export interface SecurityReport {
  https: boolean;
  hsts: boolean;
  csp: boolean;
  xFrameOptions: boolean;
  xContentTypeOptions: boolean;
  referrerPolicy: boolean;
  permissionsPolicy: boolean;
  mixedContent: string[];
  cookies: { name: string; secure: boolean; httpOnly: boolean; sameSite: string | null }[];
  headers: Record<string, string>;
  grade: string;
}

export interface ShopifyReport {
  isShopify: boolean;
  theme: string | null;
  themeId: string | null;
  apps: string[];
  paymentApps: string[];
  reviewApps: string[];
  subscriptionApps: string[];
  productPages: number;
  collectionPages: number;
  cartDetected: boolean;
  observations: Issue[];
}

export interface CrawlConfig {
  startUrl: string;
  maxPages: number;
  maxDepth: number;
  concurrency: number;
  respectRobots: boolean;
  renderJs: boolean;
}

export type CrawlPhase =
  | 'queued'
  | 'discovering'
  | 'crawling'
  | 'analyzing'
  | 'done'
  | 'error';

export interface CrawlProgress {
  phase: CrawlPhase;
  discovered: number;
  crawled: number;
  failed: number;
  queued: number;
  currentUrl: string | null;
  startedAt: string;
  finishedAt: string | null;
  elapsedMs: number;
  log: { ts: string; msg: string }[];
}

export interface CrawlReport {
  id: string;
  config: CrawlConfig;
  domain: string;
  progress: CrawlProgress;
  pages: PageRecord[];
  technologies: Technology[];
  security: SecurityReport;
  shopify: ShopifyReport;
  contacts: ContactInfo;
  sitemap: { found: boolean; url: string | null; urlCount: number };
  robots: { found: boolean; content: string | null; sitemaps: string[]; disallow: string[] };
  brokenLinks: { url: string; status: number; from: string; external: boolean }[];
  issues: Issue[];
  scores: {
    overall: number;
    seo: number;
    performance: number;
    accessibility: number;
    security: number;
    health: number;
  };
  stats: {
    totalPages: number;
    totalImages: number;
    imagesMissingAlt: number;
    totalScripts: number;
    totalLinks: number;
    brokenLinks: number;
    redirects: number;
    avgLoadMs: number;
    totalBytes: number;
    missingTitles: number;
    missingDescriptions: number;
    duplicateTitles: number;
    orphanPages: number;
    thinPages: number;
  };
  ai: AiReport | null;
}

export interface AiReport {
  generatedBy: 'openai' | 'heuristic';
  summary: string;
  highlights: string[];
  recommendations: { area: string; priority: Severity; title: string; detail: string }[];
  cro: string[];
  proposal: string;
  pitch: string;
  growth: string[];
}
