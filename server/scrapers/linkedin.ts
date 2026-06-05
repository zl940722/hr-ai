import { Page } from 'playwright';
import { ScrapedJob, newPage, randomDelay, ScraperConfig, DEFAULT_CONFIG } from './base';

/**
 * LinkedIn Jobs scraper (public search, no login required)
 * URL: https://www.linkedin.com/jobs/search?keywords={keyword}&location={location}
 */

export async function scrapeLinkedIn(
  keyword: string,
  location: string = '',
  config: Partial<ScraperConfig> = {}
): Promise<ScrapedJob[]> {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const locationParam = location ? `&location=${encodeURIComponent(location)}` : '';
  const url = `https://www.linkedin.com/jobs/search?keywords=${encodeURIComponent(keyword)}${locationParam}&position=1&pageNum=0`;

  console.log(`[LinkedIn] Scraping: ${url}`);

  const page = await newPage(config);
  const jobs: ScrapedJob[] = [];

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await randomDelay(cfg.delay);

    // LinkedIn shows a consent wall sometimes
    try {
      const acceptBtn = await page.$('button[aria-label="Accept"], .cookie-consent-accept');
      if (acceptBtn) await acceptBtn.click();
    } catch {}

    // Wait for job cards
    try {
      await page.waitForSelector('.base-card, .jobs-search__results-list li', { timeout: 8000 });
    } catch {
      console.warn('[LinkedIn] Job cards not found');
      return [];
    }

    // Scroll to load more results
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => window.scrollBy(0, 800));
      await randomDelay([500, 1000]);
    }

    // Parse job cards
    const pageJobs = await page.evaluate(() => {
      const cards = document.querySelectorAll('.base-card, .jobs-search__results-list li, .job-search-card');
      const results: any[] = [];

      cards.forEach(card => {
        const titleEl = card.querySelector('.base-search-card__title, h3');
        const companyEl = card.querySelector('.base-search-card__subtitle, h4 a, .job-search-card__company-name');
        const locationEl = card.querySelector('.job-search-card__location');
        const linkEl = card.querySelector('a[href*="/jobs/view/"]');
        const dateEl = card.querySelector('time, .job-search-card__listdate');
        const salaryEl = card.querySelector('.salary-main, [class*="salary"]');

        const title = titleEl?.textContent?.trim() || '';
        const company = companyEl?.textContent?.trim() || null;
        const loc = locationEl?.textContent?.trim() || null;
        const link = linkEl?.getAttribute('href')?.split('?')[0] || '';
        const salary = salaryEl?.textContent?.trim() || null;

        if (title) {
          results.push({
            title,
            company,
            salary,
            experience: null,
            education: null,
            location: loc,
            source: 'LinkedIn',
            link,
            tags: [],
          });
        }
      });

      return results;
    });

    jobs.push(...pageJobs);
    console.log(`[LinkedIn] ${pageJobs.length} jobs found`);

  } catch (err: any) {
    console.error(`[LinkedIn] Error: ${err.message}`);
  } finally {
    await page.context().close();
  }

  console.log(`[LinkedIn] Total: ${jobs.length} jobs`);
  return jobs;
}
