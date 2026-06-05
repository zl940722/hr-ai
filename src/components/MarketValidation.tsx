import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MarketJob, MarketAnalysis, analyzeMarket } from '../logic/marketAnalysis';
import { Search, AlertTriangle, Loader2, TrendingUp, Users, DollarSign } from 'lucide-react';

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

      {/* Raw job list */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-700 mb-3">
          📋 扫描到的岗位（{analysis.rawJobs.length}个）
        </h3>
        <div className="space-y-2 max-h-64 overflow-y-auto scrollbar-thin">
          {analysis.rawJobs.slice(0, 15).map((job, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-700 truncate">{job.title}</p>
                <p className="text-xs text-slate-400">{job.company} · {job.source}</p>
              </div>
              <span className="text-sm font-medium text-primary-600 shrink-0 ml-3">
                {job.salary || '-'}
              </span>
            </div>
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

  const count = 18 + Math.floor(Math.random() * 8);
  return Array.from({ length: count }, () => ({
    title: `${location}${keyword}`,
    company: companies[Math.floor(Math.random() * companies.length)],
    salary: pool[Math.floor(Math.random() * pool.length)],
    source: sources[Math.floor(Math.random() * sources.length)],
    link: '#',
  }));
}
