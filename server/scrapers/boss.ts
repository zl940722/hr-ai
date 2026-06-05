import { Page } from 'playwright';
import { ScrapedJob, newPage, randomDelay, ScraperConfig, DEFAULT_CONFIG } from './base';

/**
 * Boss直聘 scraper
 * 搜索URL: https://www.zhipin.com/web/geek/job?query={keyword}&city={cityCode}
 * 主要城市代码: 北京=101010100, 上海=101020100, 深圳=101280600, 广州=101280100, 香港=101320100
 */

const CITY_CODES: Record<string, string> = {
  '北京': '101010100',
  '上海': '101020100',
  '深圳': '101280600',
  '广州': '101280100',
  '杭州': '101210100',
  '成都': '101270101',
  '香港': '101320100',
  '远程': '100010000',
};

export async function scrapeBoss(
  keyword: string,
  location: string = '',
  config: Partial<ScraperConfig> = {}
): Promise<ScrapedJob[]> {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const cityCode = CITY_CODES[location] || '100010000';
  const url = `https://www.zhipin.com/web/geek/job?query=${encodeURIComponent(keyword)}&city=${cityCode}`;

  console.log(`[Boss直聘] Scraping: ${url}`);

  const page = await newPage(config);
  const jobs: ScrapedJob[] = [];

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await randomDelay(cfg.delay);

    // Check for verification/CAPTCHA
    const hasVerify = await page.$('.verify-wrap, .slide-verify, [class*="captcha"]');
    if (hasVerify) {
      console.warn('[Boss直聘] CAPTCHA detected, skipping');
      return [];
    }

    // Wait for job list
    try {
      await page.waitForSelector('.job-list-box, .search-job-result', { timeout: 8000 });
    } catch {
      console.warn('[Boss直聘] Job list not found, page structure may have changed');
      // Try to get whatever is on the page
      const pageContent = await page.content();
      if (pageContent.includes('验证码') || pageContent.includes('安全验证')) {
        return [];
      }
    }

    for (let pageNum = 1; pageNum <= cfg.maxPages; pageNum++) {
      // Parse job cards on current page
      const pageJobs = await page.evaluate(() => {
        const cards = document.querySelectorAll('.job-card-wrapper, .job-card-body, .search-job-result .job-list-box li');
        const results: any[] = [];

        cards.forEach(card => {
          const titleEl = card.querySelector('.job-name, .job-title .job-name');
          const companyEl = card.querySelector('.company-name, .company-text a');
          const salaryEl = card.querySelector('.salary, .job-info .salary');
          const infoEl = card.querySelector('.job-info, .tag-list');
          const linkEl = card.querySelector('a[href*="/job_detail"]');

          const title = titleEl?.textContent?.trim() || '';
          const company = companyEl?.textContent?.trim() || null;
          const salary = salaryEl?.textContent?.trim() || null;

          // Parse experience and education from info tags
          const infoTags = card.querySelectorAll('.tag-list span, .job-info span');
          let experience: string | null = null;
          let education: string | null = null;
          const tags: string[] = [];

          infoTags.forEach(tag => {
            const text = tag.textContent?.trim() || '';
            if (text.match(/\d+.*年|应届|不限.*经验|经验.*不限/)) experience = text;
            else if (text.match(/本科|硕士|博士|大专|不限.*学历|学历.*不限/)) education = text;
            else if (text) tags.push(text);
          });

          const link = linkEl?.getAttribute('href') || '';

          if (title) {
            results.push({
              title,
              company,
              salary,
              experience,
              education,
              location: null,
              source: 'Boss直聘',
              link: link.startsWith('http') ? link : `https://www.zhipin.com${link}`,
              tags,
            });
          }
        });

        return results;
      });

      jobs.push(...pageJobs);
      console.log(`[Boss直聘] Page ${pageNum}: ${pageJobs.length} jobs found`);

      if (pageJobs.length === 0) break;
      if (pageNum < cfg.maxPages) {
        // Try to go to next page
        try {
          const nextBtn = await page.$('.options-pages a.next, .page-next');
          if (nextBtn) {
            await nextBtn.click();
            await randomDelay(cfg.delay);
            await page.waitForSelector('.job-list-box, .search-job-result', { timeout: 5000 });
          } else {
            break;
          }
        } catch {
          break;
        }
      }
    }
  } catch (err: any) {
    console.error(`[Boss直聘] Error: ${err.message}`);
  } finally {
    await page.context().close();
  }

  console.log(`[Boss直聘] Total: ${jobs.length} jobs`);
  return jobs;
}
