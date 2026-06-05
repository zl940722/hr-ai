import { ScrapedJob, ScraperConfig, closeBrowser } from './base';
import { scrapeBoss } from './boss';
import { scrapeLinkedIn } from './linkedin';

export interface AggregateResult {
  jobs: ScrapedJob[];
  sources: { source: string; count: number; success: boolean; error?: string }[];
  elapsed: number;
}

/**
 * 聚合多平台爬虫，并行执行
 */
export async function aggregateScrape(
  keyword: string,
  location: string = '',
  config: Partial<ScraperConfig> = {}
): Promise<AggregateResult> {
  const start = Date.now();
  const sources: AggregateResult['sources'] = [];

  console.log(`\n========== 开始聚合扫描 ==========`);
  console.log(`关键词: ${keyword}`);
  console.log(`地点: ${location}`);
  console.log(`==================================\n`);

  // Run scrapers in parallel with individual error handling
  const tasks = [
    scrapeBoss(keyword, location, config)
      .then(jobs => {
        sources.push({ source: 'Boss直聘', count: jobs.length, success: true });
        return jobs;
      })
      .catch(err => {
        sources.push({ source: 'Boss直聘', count: 0, success: false, error: err.message });
        return [] as ScrapedJob[];
      }),

    scrapeLinkedIn(keyword, location, config)
      .then(jobs => {
        sources.push({ source: 'LinkedIn', count: jobs.length, success: true });
        return jobs;
      })
      .catch(err => {
        sources.push({ source: 'LinkedIn', count: 0, success: false, error: err.message });
        return [] as ScrapedJob[];
      }),
  ];

  const results = await Promise.all(tasks);
  const allJobs = results.flat();

  const elapsed = Date.now() - start;

  console.log(`\n========== 扫描完成 ==========`);
  console.log(`总耗时: ${(elapsed / 1000).toFixed(1)}s`);
  console.log(`总岗位: ${allJobs.length}`);
  sources.forEach(s => {
    console.log(`  ${s.source}: ${s.success ? `${s.count}个` : `失败(${s.error})`}`);
  });
  console.log(`==============================\n`);

  // Clean up browser
  await closeBrowser();

  return { jobs: allJobs, sources, elapsed };
}
