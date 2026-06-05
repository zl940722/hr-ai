import { useState } from 'react';
import { motion } from 'framer-motion';
import { QuizResult } from '../types';
import { Copy, Check, Download, RotateCcw } from 'lucide-react';
import MarketValidation from './MarketValidation';
import AIReportCard from './AIReportCard';

interface MarketData {
  totalJobs: number;
  salaryMedian: number;
  salaryMin: number;
  salaryMax: number;
  competitors: { company: string; count: number }[];
}

interface Props {
  result: QuizResult;
  basicInfo: { jobTitle: string; location: string; salary: string };
  onRestart: () => void;
}

export default function ResultPage({ result, basicInfo, onRestart }: Props) {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'persona' | 'jd' | 'market' | 'ai'>('persona');
  const [marketData, setMarketData] = useState<MarketData | null>(null);

  const jdText = formatJD(result, basicInfo);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(jdText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([jdText], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `JD_${basicInfo.jobTitle || '岗位画像'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Default market data for AI report (used before market scan completes)
  const effectiveMarketData: MarketData = marketData || {
    totalJobs: 20,
    salaryMedian: 35,
    salaryMin: 20,
    salaryMax: 70,
    competitors: [],
  };

  return (
    <div className="min-h-screen pb-12">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <h1 className="text-lg font-semibold text-slate-800">📊 测试结果</h1>
          <button
            onClick={onRestart}
            className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-primary-600 transition-colors"
          >
            <RotateCcw size={14} />
            重新测试
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 pt-8">
        {/* Persona Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gradient-to-br from-primary-50 to-blue-50 rounded-2xl p-6 mb-8 border border-primary-100"
        >
          <div className="text-4xl mb-3">{result.personaTitle.split(' ')[0]}</div>
          <h2 className="text-2xl font-bold text-slate-800 mb-4">
            {result.personaTitle.split(' ').slice(1).join(' ')}
          </h2>

          {/* Tags */}
          <div className="flex flex-wrap gap-2 mb-5">
            {result.strengths.map((tag, i) => (
              <motion.span
                key={tag}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + i * 0.05 }}
                className="px-3 py-1 bg-white/80 text-primary-700 rounded-full text-xs font-medium border border-primary-200"
              >
                {tag}
              </motion.span>
            ))}
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            {result.personaSummary}
          </p>
        </motion.div>

        {/* Tabs */}
        <div className="flex gap-1 bg-slate-100 rounded-xl p-1 mb-6">
          {[
            { key: 'persona', label: '岗位画像' },
            { key: 'jd', label: '生成JD' },
            { key: 'market', label: '🔍 市场验证' },
            { key: 'ai', label: '✨ AI诊断' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab.key
                  ? 'bg-white text-primary-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'persona' && (
            <div className="space-y-4">
              <Section title="🎯 岗位使命" content={result.jd.mission} />
              <Section title="📋 核心职责" items={result.jd.responsibilities} />
              <Section title="💪 必备条件" items={result.jd.mustHaves} />
              <Section title="⭐ 加分项" items={result.jd.niceToHaves} />
              <Section title="🌱 成长路径" content={result.jd.growthPath} />
              <Section title="🤝 文化匹配" content={result.jd.cultureFit} />
            </div>
          )}

          {activeTab === 'jd' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="flex items-center justify-end gap-1 px-4 py-2 border-b border-slate-100">
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                >
                  {copied ? <Check size={13} className="text-green-500" /> : <Copy size={13} />}
                  {copied ? '已复制' : '复制'}
                </button>
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                >
                  <Download size={13} />
                  下载MD
                </button>
              </div>
              <div className="p-6 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed font-mono">
                {jdText}
              </div>
            </div>
          )}

          {activeTab === 'market' && (
            <MarketValidation
              keywords={[basicInfo.jobTitle, basicInfo.location]}
              location={basicInfo.location}
              userBudget={basicInfo.salary}
              onDataLoaded={setMarketData}
            />
          )}

          {activeTab === 'ai' && (
            <AIReportCard
              result={result}
              basicInfo={basicInfo}
              marketData={effectiveMarketData}
            />
          )}
        </motion.div>
      </div>
    </div>
  );
}

function Section({ title, content, items }: { title: string; content?: string; items?: string[] }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <h3 className="text-sm font-semibold text-slate-700 mb-3">{title}</h3>
      {content && <p className="text-sm text-slate-600 leading-relaxed">{content}</p>}
      {items && (
        <ul className="space-y-2">
          {items.map((item, i) => (
            <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
              <span className="text-primary-400 mt-0.5">•</span>
              {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function formatJD(result: QuizResult, info: { jobTitle: string; location: string; salary: string }): string {
  const lines: string[] = [];
  lines.push(`# ${info.jobTitle}`);
  lines.push('');
  if (info.location) lines.push(`📍 ${info.location}`);
  if (info.salary) lines.push(`💰 ${info.salary}`);
  lines.push('');
  lines.push(`**岗位画像：** ${result.personaTitle}`);
  lines.push('');
  lines.push(`**核心关键词：** ${result.strengths.join(' · ')}`);
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 岗位使命');
  lines.push(result.jd.mission);
  lines.push('');
  lines.push('## 核心职责');
  result.jd.responsibilities.forEach((r, i) => lines.push(`${i + 1}. ${r}`));
  lines.push('');
  lines.push('## 任职要求');
  result.jd.mustHaves.forEach((r, i) => lines.push(`${i + 1}. ${r}`));
  lines.push('');
  lines.push('## 加分项');
  result.jd.niceToHaves.forEach((r, i) => lines.push(`${i + 1}. ${r}`));
  lines.push('');
  lines.push('## 文化匹配');
  lines.push(result.jd.cultureFit);
  lines.push('');
  lines.push('## 成长路径');
  lines.push(result.jd.growthPath);
  return lines.join('\n');
}
