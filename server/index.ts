import express from 'express';
import cors from 'cors';
import { aggregateScrape } from './scrapers/aggregate';
import { generateAIReport } from './aiReport';
import { generateDynamicQuestions } from './questionGen';

const app = express();
app.use(cors());
app.use(express.json());

let isScraping = false;

// POST /api/market-search - 爬虫扫描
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
    const totalJobs = result.jobs.length;
    
    if (totalJobs === 0) {
      const mockJobs = generateMockData(keywords, location);
      return res.json({ success: true, data: mockJobs, mock: true, sources: result.sources, elapsed: result.elapsed });
    }

    res.json({ success: true, data: result.jobs, mock: false, sources: result.sources, elapsed: result.elapsed });
  } catch (err: any) {
    const mockJobs = generateMockData(keywords, location);
    res.json({ success: true, data: mockJobs, mock: true, error: err.message });
  } finally {
    isScraping = false;
  }
});

// POST /api/ai-report - AI论证报告
app.post('/api/ai-report', async (req, res) => {
  try {
    const report = await generateAIReport(req.body);
    res.json({ success: true, report });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/generate-questions - AI动态生成矛盾探测题
app.post('/api/generate-questions', async (req, res) => {
  try {
    const { answers, category, categoryLabel } = req.body;
    if (!answers || !Array.isArray(answers)) {
      return res.status(400).json({ success: false, error: 'answers array is required' });
    }
    const questions = await generateDynamicQuestions({ answers, category, categoryLabel });
    res.json({ success: true, questions });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/health
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', scraping: isScraping });
});

function generateMockData(keywords: string[], location: string) {
  const companies = ['海底捞', '蜜雪冰城', '锅圈食汇', '喜茶', '奈雪的茶', '瑞幸咖啡', '星巴克', '麦当劳', '肯德基', '必胜客', '元气森林', '茶百道'];
  const salaryPools = ['25-35K', '30-40K', '35-45K', '40-50K', '45-60K', '50-70K'];
  const sources = ['Boss直聘', '猎聘', '拉勾', 'LinkedIn'];
  const expPools = ['1-3年', '3-5年', '5-10年', '不限'];
  const tagPool = ['五险一金', '年终奖', '带薪年假', '弹性工作', '餐补', '交通补贴', '股权激励', '扁平管理'];
  const keyword = keywords[0] || '岗位';
  const count = 15 + Math.floor(Math.random() * 10);

  return Array.from({ length: count }, () => {
    const company = companies[Math.floor(Math.random() * companies.length)];
    const salary = salaryPools[Math.floor(Math.random() * salaryPools.length)];
    const exp = expPools[Math.floor(Math.random() * expPools.length)];
    const tags = Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () =>
      tagPool[Math.floor(Math.random() * tagPool.length)]
    ).filter((v, idx, arr) => arr.indexOf(v) === idx);

    return {
      title: keyword,
      company,
      salary,
      source: sources[Math.floor(Math.random() * sources.length)],
      link: '#',
      experience: exp,
      education: '本科',
      tags,
      description: `【岗位职责】
1. 全面负责${location}门店日常运营管理，包括人员排班、库存管理、成本控制
2. 制定并执行门店销售计划，达成月度/季度营收目标
3. 管理门店团队（8-15人），负责招聘、培训、绩效考核
4. 维护门店食品安全标准和卫生规范
5. 分析经营数据（客流、客单价、损耗率），持续优化运营效率

【任职要求】
1. ${exp}以上餐饮/零售行业管理经验，有连锁品牌经验优先
2. 熟悉门店运营全流程，具备独立开店/拓店能力
3. 优秀的团队管理和沟通协调能力
4. 数据敏感，熟练使用Excel/POS系统
5. 能适应轮班制工作，抗压能力强

【薪资福利】
${salary}/月 + 绩效奖金 + 门店利润分红
入职即缴五险一金，带薪年假10天起`,
    };
  });
}

const PORT = process.env.PORT || 3271;
app.listen(PORT, () => {
  console.log(`\n🚀 HR-AI Market API server`);
  console.log(`   http://localhost:${PORT}`);
  console.log(`   POST /api/market-search`);
  console.log(`   POST /api/ai-report`);
  console.log(`   POST /api/generate-questions`);
  console.log(`   GET  /api/health\n`);
});
