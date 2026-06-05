import { chromium, Browser, Page } from 'playwright';

export interface ScrapedJob {
  title: string;
  company: string | null;
  salary: string | null;
  experience: string | null;
  education: string | null;
  location: string | null;
  source: string;
  link: string;
  tags: string[];
  description?: string;
}

export interface ScraperConfig {
  headless: boolean;
  timeout: number;       // ms per page
  maxPages: number;      // max pages to crawl
  delay: [number, number]; // min-max delay between actions (ms)
  userAgent?: string;
  proxy?: string;
}

const DEFAULT_CONFIG: ScraperConfig = {
  headless: true,
  timeout: 15000,
  maxPages: 3,
  delay: [1500, 3000],
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};

const randomDelay = ([min, max]: [number, number]) =>
  new Promise(r => setTimeout(r, min + Math.random() * (max - min)));

let browserInstance: Browser | null = null;

export async function getBrowser(config: Partial<ScraperConfig> = {}): Promise<Browser> {
  if (browserInstance && browserInstance.isConnected()) return browserInstance;

  const cfg = { ...DEFAULT_CONFIG, ...config };

  // Try Playwright's bundled Chromium first, fall back to system Chrome
  try {
    browserInstance = await chromium.launch({
      headless: cfg.headless,
      args: [
        '--disable-blink-features=AutomationControlled',
        '--no-sandbox',
      ],
    });
  } catch {
    // Fall back to system Chrome
    console.log('[Browser] Bundled Chromium not found, using system Chrome');
    browserInstance = await chromium.launch({
      headless: cfg.headless,
      executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      args: [
        '--disable-blink-features=AutomationControlled',
        '--no-sandbox',
      ],
    });
  }
  return browserInstance;
}

export async function closeBrowser() {
  if (browserInstance) {
    await browserInstance.close();
    browserInstance = null;
  }
}

export async function newPage(config: Partial<ScraperConfig> = {}): Promise<Page> {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const browser = await getBrowser(config);
  const context = await browser.newContext({
    userAgent: cfg.userAgent,
    viewport: { width: 1440, height: 900 },
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
  });

  // Mask webdriver flag
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
  });

  const page = await context.newPage();
  page.setDefaultTimeout(cfg.timeout);
  return page;
}

export { DEFAULT_CONFIG, randomDelay };
