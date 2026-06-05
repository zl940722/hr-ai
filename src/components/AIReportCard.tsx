import { useState, useEffect } from 'react';
import { Loader2, Sparkles, AlertTriangle } from 'lucide-react';
import { QuizResult } from '../types';

interface Props {
  result: QuizResult;
  basicInfo: { jobTitle: string; location: string; salary: string };
  marketData: {
    totalJobs: number;
    salaryMedian: number;
    salaryMin: number;
    salaryMax: number;
    competitors: { company: string; count: number }[];
  };
}

export default function AIReportCard({ result, basicInfo, marketData }: Props) {
  const [report, setReport] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchReport();
  }, []);

  const fetchReport = async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('http://localhost:3271/api/ai-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobTitle: basicInfo.jobTitle,
          location: basicInfo.location,
          salary: basicInfo.salary,
          personaTitle: result.personaTitle,
          strengths: result.strengths,
          jd: result.jd,
          marketData,
        }),
      });

      const json = await res.json();
      if (!json.success) throw new Error(json.error || '生成失败');
      setReport(json.report);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <Loader2 className="w-8 h-8 text-primary-500 animate-spin mb-4" />
        <p className="text-sm text-slate-500">AI正在分析岗位与市场数据...</p>
        <p className="text-xs text-slate-400 mt-1">预计5-10秒</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
          <span>AI报告生成失败：{error}</span>
        </div>
        <button
          onClick={fetchReport}
          className="w-full py-2.5 text-sm text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors"
        >
          🔄 重试
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* AI badge */}
      <div className="flex items-center gap-2 mb-2">
        <Sparkles size={16} className="text-primary-500" />
        <span className="text-sm font-medium text-slate-700">AI诊断报告</span>
      </div>

      {/* Report content */}
      <div className="bg-gradient-to-br from-primary-50 to-indigo-50 rounded-xl p-5 border border-primary-100">
        <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
          {report.split('\n').map((line, i) => {
            if (line.startsWith('### ')) {
              return (
                <h3 key={i} className="text-base font-semibold text-slate-800 mt-4 mb-2 first:mt-0">
                  {line.replace('### ', '')}
                </h3>
              );
            }
            if (line.trim() === '') return <div key={i} className="h-2" />;
            return <p key={i} className="mb-1">{line}</p>;
          })}
        </div>
      </div>

      {/* Regenerate */}
      <button
        onClick={fetchReport}
        className="w-full py-2.5 text-sm text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors"
      >
        🔄 重新生成
      </button>
    </div>
  );
}
