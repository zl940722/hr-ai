import express from 'express';
import cors from 'cors';
import { aggregateScrape } from './scrapers/aggregate';

const app = express();
app.use(cors());
app.use(express.json());

// Rate limiting: prevent concurrent scrapes
let isScraping = false;

// 市场数据搜索API - 爬虫版
app.post('/api/market-search', async (req, res) => {
  const { keywords, location } = req.body;

  if (!keywords || !Array.isArray(keywords) || keywords.length === 0) {
    return res.status(400).json({ success: false, error: 'keywords is required' });
  }

  if (isScraping) {
    return res.status(429).json({ success: false, error: '已有扫描任务在运行，请稍后重试' });
  }

  isScraping = true;
  const keyword = keywords.join(' ');

  // Timeout wrapper - 30s max
  const scrapeWithTimeout = Promise.race([
    aggregateScrape(keyword, location, {
      headless: true,
      maxPages: 2,
      delay: [2000, 4000],
    }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('扫描超时(30s)')), 30000)
    ),
  ]);

  try {
    const result = await scrapeWithTimeout as Awaited<ReturnType<typeof aggregateScrape>>;

    // If all scrapers failed, fall back to mock
    const totalJobs = result.jobs.length;
    if (totalJobs === 0) {
      console.log('[Server] All scrapers returned 0 results, using mock data');
      const mockJobs = generateMockData(keywords, location);
      return res.json({
        success: true,
        data: mockJobs,
        mock: true,
        sources: result.sources,
        elapsed: result.elapsed,
      });
    }

    res.json({
      success: true,
      data: result.jobs,
      mock: false,
      sources: result.sources,
      elapsed: result.elapsed,
    });
  } catch (err: any) {
    console.error('[Server] Scrape error:', err.message);
    // Fallback to mock on error
    const mockJobs = generateMockData(keywords, location);
    res.json({
      success: true,
      data: mockJobs,
      mock: true,
      error: err.message,
    });
  } finally {
    isScraping = false;
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', scraping: isScraping });
});

// Mock data generator (fallback)
function generateMockData(keywords: string[], location: string) {
  const companies = ['海底捞', '蜜雪冰城', '锅圈食汇', '喜茶', '奈雪的茶', '瑞幸咖啡', '星巴克', '麦当劳', '肯德基', '必胜客', '元气森林', '茶百道'];
  const salaryPools = ['25-35K', '30-40K', '35-45K', '40-50K', '45-60K', '50-70K'];
  const sources = ['Boss直聘', '猎聘', '拉勾', 'LinkedIn'];

  const count = 15 + Math.floor(Math.random() * 10);
  return Array.from({ length: count }, () => ({
    title: `${location}${keywords[0] || '岗位'}`,
    company: companies[Math.floor(Math.random() * companies.length)],
    salary: salaryPools[Math.floor(Math.random() * salaryPools.length)],
    source: sources[Math.floor(Math.random() * sources.length)],
    link: '#',
    experience: null,
    education: null,
    tags: [],
  }));
}

const PORT = process.env.PORT || 3271;
app.listen(PORT, () => {
  console.log(`\n🚀 HR-AI Market API server`);
  console.log(`   http://localhost:${PORT}`);
  console.log(`   POST /api/market-search`);
  console.log(`   GET  /api/health\n`);
});
