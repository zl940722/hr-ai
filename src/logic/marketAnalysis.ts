export interface MarketJob {
  title: string;
  company: string | null;
  salary: string | null;
  source: string;
  link: string;
  description?: string;
  tags?: string[];
  experience?: string;
  education?: string;
}

export interface MarketAnalysis {
  totalJobs: number;        // 供给量
  salaryStats: {
    min: number;
    max: number;
    median: number;
    average: number;
    distribution: { range: string; count: number }[];
  };
  competitors: { company: string; count: number }[];
  sources: { source: string; count: number }[];
  verdict: string;          // AI论证结论
  isMock: boolean;
  rawJobs: MarketJob[];
}

// Parse salary string like "30-50K" to [30, 50]
function parseSalary(s: string | null): [number, number] | null {
  if (!s) return null;
  const match = s.match(/(\d+(?:\.\d+)?)\s*[-~至]\s*(\d+(?:\.\d+)?)/);
  if (!match) return null;
  return [parseFloat(match[1]), parseFloat(match[2])];
}

export function analyzeMarket(jobs: MarketJob[], userBudget: string): MarketAnalysis {
  // Filter jobs with salary info
  const salaryJobs = jobs.filter(j => j.salary);
  const salaryRanges = salaryJobs
    .map(j => parseSalary(j.salary))
    .filter((s): s is [number, number] => s !== null);

  // Salary stats
  const allNumbers = salaryRanges.flatMap(([min, max]) => [min, max]);
  const midPoints = salaryRanges.map(([min, max]) => (min + max) / 2);
  
  const sorted = [...midPoints].sort((a, b) => a - b);
  const median = sorted.length > 0 ? sorted[Math.floor(sorted.length / 2)] : 0;
  const average = midPoints.length > 0 ? midPoints.reduce((a, b) => a + b, 0) / midPoints.length : 0;
  const min = allNumbers.length > 0 ? Math.min(...allNumbers) : 0;
  const max = allNumbers.length > 0 ? Math.max(...allNumbers) : 0;

  // Distribution
  const buckets: Record<string, number> = {};
  const ranges = ['10-20K', '20-30K', '30-40K', '40-50K', '50-70K', '70K+'];
  ranges.forEach(r => { buckets[r] = 0; });
  
  midPoints.forEach(mp => {
    if (mp < 20) buckets['10-20K']++;
    else if (mp < 30) buckets['20-30K']++;
    else if (mp < 40) buckets['30-40K']++;
    else if (mp < 50) buckets['40-50K']++;
    else if (mp < 70) buckets['50-70K']++;
    else buckets['70K+']++;
  });

  const distribution = Object.entries(buckets)
    .filter(([, count]) => count > 0)
    .map(([range, count]) => ({ range, count }));

  // Competitors
  const companyMap: Record<string, number> = {};
  jobs.forEach(j => {
    if (j.company) {
      companyMap[j.company] = (companyMap[j.company] || 0) + 1;
    }
  });
  const competitors = Object.entries(companyMap)
    .map(([company, count]) => ({ company, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // Sources
  const sourceMap: Record<string, number> = {};
  jobs.forEach(j => {
    sourceMap[j.source] = (sourceMap[j.source] || 0) + 1;
  });
  const sources = Object.entries(sourceMap)
    .map(([source, count]) => ({ source, count }));

  // Budget comparison
  const budgetRange = parseSalary(userBudget);
  const budgetMid = budgetRange ? (budgetRange[0] + budgetRange[1]) / 2 : null;

  // Verdict
  let verdict = '';
  if (salaryJobs.length > 0 && budgetMid) {
    const diff = median - budgetMid;
    const pct = Math.abs(diff / median * 100).toFixed(0);
    
    if (diff > 0) {
      verdict = `⚠️ 你的薪资预算（${userBudget}）低于市场中位数（${median.toFixed(0)}K），差距约${pct}%。建议上调至 ${Math.ceil(median * 0.9)}-${Math.ceil(median * 1.1)}K 以提高竞争力。`;
    } else if (diff < -5) {
      verdict = `✅ 你的薪资预算（${userBudget}）高于市场中位数（${median.toFixed(0)}K），有较强吸引力。`;
    } else {
      verdict = `👍 你的薪资预算（${userBudget}）基本匹配市场中位数（${median.toFixed(0)}K），处于合理区间。`;
    }
  } else if (salaryJobs.length === 0) {
    verdict = '⚠️ 未获取到足够的薪资数据，建议手动在招聘网站搜索确认市场行情。';
  }

  // Supply verdict
  if (jobs.length < 10) {
    verdict += `\n\n⚠️ 市场上仅发现${jobs.length}个相似岗位，供给偏少，招聘周期可能较长。`;
  } else if (jobs.length >= 20) {
    verdict += `\n\n✅ 市场上有${jobs.length}个相似岗位在招，供给充足，但竞争也可能激烈。`;
  }

  // Competitor verdict
  if (competitors.length >= 3) {
    const topNames = competitors.slice(0, 3).map(c => c.company).join('、');
    verdict += `\n\n⚔️ 竞品${topNames}等也在抢人，需要在薪资或福利上体现差异化。`;
  }

  return {
    totalJobs: jobs.length,
    salaryStats: { min, max, median, average, distribution },
    competitors,
    sources,
    verdict,
    isMock: false,
    rawJobs: jobs,
  };
}
