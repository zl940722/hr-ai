import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MarketJob, MarketAnalysis, analyzeMarket } from '../logic/marketAnalysis';
import { Search, AlertTriangle, Loader2, TrendingUp, Users, DollarSign, X, ExternalLink, ChevronRight } from 'lucide-react';

interface Props {
  keywords: string[];  // e.g. ['店长', '餐饮', '香港']
  location: string;
  userBudget: string;
  onDataLoaded?: (data: {
    totalJobs: number;
    salaryMedian: number;
    salaryMin: number;
    salaryMax: number;
    competitors: { company: string; count: number }[];
  }) => void;
}

interface ScanMeta {
  sources: { source: string; count: number; success: boolean; error?: string }[];
  elapsed: number;
}

export default function MarketValidation({ keywords, location, userBudget, onDataLoaded }: Props) {
  const [analysis, setAnalysis] = useState<MarketAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanMeta, setScanMeta] = useState<ScanMeta | null>(null);
  const [selectedJob, setSelectedJob] = useState<MarketJob | null>(null);

  useEffect(() => {
    fetchMarketData();
  }, []);

  const fetchMarketData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const res = await fetch('http://localhost:3271/api/market-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keywords, location }),
      });
      
      const json = await res.json();
      if (!json.success) throw new Error(json.error || '搜索失败');
      
      const jobs: MarketJob[] = json.data;
      const result = analyzeMarket(jobs, userBudget);
      result.isMock = json.mock || false;
      setAnalysis(result);
      if (onDataLoaded) {
        onDataLoaded({
          totalJobs: result.totalJobs,
          salaryMedian: result.salaryStats.median,
          salaryMin: result.salaryStats.min,
          salaryMax: result.salaryStats.max,
          competitors: result.competitors,
        });
      }
      if (json.sources || json.elapsed) {
        setScanMeta({ sources: json.sources || [], elapsed: json.elapsed || 0 });
      }
    } catch (err: any) {
      // 后端未启动时使用纯前端模拟
      console.warn('Backend unavailable, using local mock:', err.message);
      const mockJobs = generateLocalMock(keywords, location);
      const result = analyzeMarket(mockJobs, userBudget);
      result.isMock = true;
      setAnalysis(result);
      if (onDataLoaded) {
        onDataLoaded({
          totalJobs: result.totalJobs,
          salaryMedian: result.salaryStats.median,
          salaryMin: result.salaryStats.min,
          salaryMax: result.salaryStats.max,
          competitors: result.competitors,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <Loader2 className="w-8 h-8 text-primary-500 animate-spin mb-4" />
        <p className="text-sm text-slate-500">正在扫描招聘市场...</p>
        <p className="text-xs text-slate-400 mt-1">搜索 "{keywords.join(' ')}" 相关岗位</p>
      </div>
    );
  }

  if (!analysis) return null;

  const maxDistCount = Math.max(...analysis.salaryStats.distribution.map(d => d.count), 1);

  return (
    <>
      <div className="space-y-5">
        {/* Mock data warning */}
        {analysis.isMock && (
          <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            <span>当前使用模拟数据演示。配置 SERPAPI_KEY 或启动爬虫后端后可接入真实招聘市场数据。</span>
          </div>
        )}

        {/* Scan status */}
        {scanMeta && !analysis.isMock && (
          <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-xl text-xs text-green-700">
            <span>✅ 扫描完成 · {(scanMeta.elapsed / 1000).toFixed(1)}s</span>
            <span className="text-green-400">|</span>
            <div className="flex gap-2">
              {scanMeta.sources.map(s => (
                <span key={s.source} className={s.success ? '' : 'line-through opacity-50'}>
                  {s.source}: {s.success ? `${s.count}个` : '失败'}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* AI Verdict */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-primary-50 to-indigo-50 rounded-xl p-5 border border-primary-100"
        >
          <h3 className="text-sm font-semibold text-primary-800 mb-3 flex items-center gap-1.5">
            <Search size={14} /> 市场诊断
          </h3>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {analysis.verdict}
          </p>
        </motion.div>

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-3">
          <StatCard
            icon={<TrendingUp size={16} />}
            label="在招岗位"
            value={`${analysis.totalJobs}`}
            sub="个相似职位"
            color="blue"
          />
          <StatCard
            icon={<DollarSign size={16} />}
            label="薪资中位数"
            value={`${analysis.salaryStats.median.toFixed(0)}K`}
            sub={`${analysis.salaryStats.min.toFixed(0)}-${analysis.salaryStats.max.toFixed(0)}K`}
            color="green"
          />
          <StatCard
            icon={<Users size={16} />}
            label="竞品抢人"
            value={`${analysis.competitors.length}`}
            sub="家公司"
            color="orange"
          />
        </div>

        {/* Salary distribution */}
        {analysis.salaryStats.distribution.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-4">💰 薪资分布</h3>
            <div className="space-y-2.5">
              {analysis.salaryStats.distribution.map(d => (
                <div key={d.range} className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 w-14 shrink-0">{d.range}</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-5 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(d.count / maxDistCount) * 100}%` }}
                      transition={{ duration: 0.6, delay: 0.2 }}
                      className="h-full bg-primary-500 rounded-full flex items-center justify-end pr-2"
                    >
                      <span className="text-[10px] text-white font-medium">{d.count}</span>
                    </motion.div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Competitors */}
        {analysis.competitors.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">⚔️ 竞品在招</h3>
            <div className="flex flex-wrap gap-2">
              {analysis.competitors.map(c => (
                <span
                  key={c.company}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-full text-xs"
                >
                  <span className="font-medium text-slate-700">{c.company}</span>
                  <span className="text-slate-400">×{c.count}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Raw job list - clickable */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">
            📋 扫描到的岗位（{analysis.rawJobs.length}个）
            <span className="text-xs font-normal text-slate-400 ml-2">点击查看JD详情</span>
          </h3>
          <div className="space-y-1 max-h-80 overflow-y-auto scrollbar-thin">
            {analysis.rawJobs.map((job, i) => (
              <motion.button
                key={i}
                onClick={() => setSelectedJob(job)}
                whileTap={{ scale: 0.98 }}
                className="w-full flex items-center justify-between py-3 px-3 rounded-lg hover:bg-slate-50 active:bg-slate-100 transition-colors text-left border-b border-slate-50 last:border-0"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700 truncate">{job.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {job.company} · {job.source}
                    {job.experience && <span className="ml-1.5">· {job.experience}</span>}
                  </p>
                  {job.tags && job.tags.length > 0 && (
                    <div className="flex gap-1 mt-1.5">
                      {job.tags.slice(0, 3).map(tag => (
                        <span key={tag} className="px-1.5 py-0.5 bg-primary-50 text-primary-600 text-[10px] rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-3">
                  <span className="text-sm font-medium text-primary-600">
                    {job.salary || '-'}
                  </span>
                  <ChevronRight size={14} className="text-slate-300" />
                </div>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Retry */}
        <button
          onClick={fetchMarketData}
          className="w-full py-2.5 text-sm text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors"
        >
          🔄 重新扫描
        </button>
      </div>

      {/* Job Detail Modal */}
      <AnimatePresence>
        {selectedJob && (
          <JobDetailModal job={selectedJob} onClose={() => setSelectedJob(null)} />
        )}
      </AnimatePresence>
    </>
  );
}

function StatCard({ icon, label, value, sub, color }: {
  icon: React.ReactNode; label: string; value: string; sub: string; color: string;
}) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    green: 'bg-green-50 text-green-600 border-green-100',
    orange: 'bg-orange-50 text-orange-600 border-orange-100',
  };
  return (
    <div className={`rounded-xl p-3 border ${colors[color] || colors.blue}`}>
      <div className="flex items-center gap-1.5 mb-1 opacity-70">
        {icon}
        <span className="text-[10px] font-medium">{label}</span>
      </div>
      <div className="text-xl font-bold">{value}</div>
      <div className="text-[10px] opacity-60">{sub}</div>
    </div>
  );
}

function JobDetailModal({ job, onClose }: { job: MarketJob; onClose: () => void }) {
  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 z-40"
        onClick={onClose}
      />
      {/* Panel */}
      <motion.div
        initial={{ opacity: 0, y: '100%' }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-2xl max-h-[85vh] overflow-y-auto shadow-2xl"
      >
        {/* Handle bar */}
        <div className="sticky top-0 bg-white z-10 pt-3 pb-2 px-5 border-b border-slate-100">
          <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-3" />
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0 pr-4">
              <h2 className="text-lg font-bold text-slate-800">{job.title}</h2>
              <div className="flex items-center gap-2 mt-1.5 text-sm text-slate-500">
                <span className="font-medium text-slate-700">{job.company || '未知公司'}</span>
                <span>·</span>
                <span>{job.source}</span>
                {job.experience && <><span>·</span><span>{job.experience}</span></>}
                {job.education && <><span>·</span><span>{job.education}</span></>}
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
            >
              <X size={18} className="text-slate-400" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* Salary */}
          {job.salary && (
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold text-primary-600">{job.salary}</span>
              <span className="text-xs text-slate-400">月薪</span>
            </div>
          )}

          {/* Tags */}
          {job.tags && job.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {job.tags.map(tag => (
                <span key={tag} className="px-2.5 py-1 bg-primary-50 text-primary-700 text-xs rounded-lg border border-primary-100">
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* JD Description */}
          {job.description ? (
            <div className="space-y-4">
              <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                {job.description}
              </div>
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-400">该岗位暂无详细JD内容</p>
              {job.link && job.link !== '#' && (
                <p className="text-xs text-slate-400 mt-1">可通过下方链接查看原始招聘信息</p>
              )}
            </div>
          )}

          {/* View original link */}
          {job.link && job.link !== '#' && (
            <a
              href={job.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-3 bg-primary-50 text-primary-700 rounded-xl text-sm font-medium hover:bg-primary-100 transition-colors"
            >
              <ExternalLink size={14} />
              查看原始招聘信息
            </a>
          )}
        </div>
      </motion.div>
    </>
  );
}

// Local mock data generator
function generateLocalMock(keywords: string[], location: string): MarketJob[] {
  const companies = ['海底捞', '蜜雪冰城', '锅圈食汇', '喜茶', '奈雪的茶', '瑞幸咖啡', '星巴克', '麦当劳', '肯德基', '必胜客', '元气森林', '茶百道', '书亦烧仙草', '古茗'];
  const salaryPools = [
    ['20-30K', '25-35K', '30-40K', '35-45K', '40-55K', '50-70K'],
    ['25-35K', '30-40K', '35-50K', '40-55K', '45-60K', '55-80K'],
  ];
  const pool = salaryPools[keywords.some(k => k.includes('总监') || k.includes('负责人')) ? 1 : 0];
  const sources = ['Boss直聘', '猎聘', '拉勾', 'LinkedIn'];
  const keyword = keywords[0] || '岗位';
  const expPools = ['1-3年', '3-5年', '5-10年', '不限'];
  const eduPools = ['大专', '本科', '不限'];
  const tagPool = ['五险一金', '年终奖', '带薪年假', '弹性工作', '餐补', '交通补贴', '股权激励', '扁平管理', '快速晋升', '海外机会', '团队旅游', '免费培训'];

  const count = 18 + Math.floor(Math.random() * 8);
  return Array.from({ length: count }, (_, i) => {
    const company = companies[Math.floor(Math.random() * companies.length)];
    const salary = pool[Math.floor(Math.random() * pool.length)];
    const exp = expPools[Math.floor(Math.random() * expPools.length)];
    const edu = eduPools[Math.floor(Math.random() * eduPools.length)];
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
      education: edu,
      tags,
      description: generateMockJD(keyword, company, salary, location, exp),
    };
  });
}

function generateMockJD(keyword: string, company: string, salary: string, location: string, exp: string): string {
  const isManager = keyword.includes('店长') || keyword.includes('经理') || keyword.includes('总监');
  const isRetail = keyword.includes('店长') || keyword.includes('门店') || keyword.includes('餐饮');

  if (isRetail && isManager) {
    return `【岗位职责】
1. 全面负责${location}门店日常运营管理，包括人员排班、库存管理、成本控制
2. 制定并执行门店销售计划，达成月度/季度营收目标（KPI: 月均增长15%+）
3. 管理门店团队（8-15人），负责招聘、培训、绩效考核
4. 维护门店食品安全标准和卫生规范，确保通过各项检查
5. 分析经营数据（客流、客单价、损耗率），持续优化运营效率
6. 处理客诉和突发事件，维护品牌形象

【任职要求】
1. ${exp}以上餐饮/零售行业管理经验，有连锁品牌经验优先
2. 熟悉门店运营全流程，具备独立开店/拓店能力
3. 优秀的团队管理和沟通协调能力
4. 数据敏感，熟练使用Excel/POS系统
5. 能适应轮班制工作，抗压能力强
6. ${location === '香港' ? '持有香港身份证/工作签证，粤语流利' : '当地户籍优先'}

【薪资福利】
${salary}/月 + 绩效奖金 + 门店利润分红
入职即缴五险一金，带薪年假10天起`;
  }

  if (keyword.includes('运营') || keyword.includes('市场')) {
    return `【岗位职责】
1. 负责${location}区域的市场运营策略制定与执行
2. 搭建并管理本地化运营团队，推动业务从0到1落地
3. 分析市场数据和用户行为，优化获客成本和转化率
4. 对接总部资源，协调跨部门协作
5. 制定预算计划并监控ROI

【任职要求】
1. ${exp}以上互联网/消费品行业运营经验
2. 有区域市场开拓经验，熟悉${location}本地市场
3. 数据驱动思维，熟练使用数据分析工具
4. 优秀的资源整合和项目管理能力

【薪资福利】
${salary}/月 + 年终奖金（2-4个月）
五险一金 + 补充商业保险 + 弹性工作`;
  }

  // Generic fallback
  return `【岗位职责】
1. 负责${keyword}相关工作，推动业务目标达成
2. 参与团队管理和跨部门协作
3. 制定工作计划并跟踪执行进度
4. 分析业务数据，提出优化建议
5. 完成上级交办的其他工作

【任职要求】
1. ${exp}以上${keyword}相关经验
2. 具备良好的沟通能力和团队合作精神
3. 工作认真负责，有较强的学习能力
4. 本科及以上学历

【薪资福利】
${salary}/月
五险一金 + 年终奖 + 带薪年假`;
}
