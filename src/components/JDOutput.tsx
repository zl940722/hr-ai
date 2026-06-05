import { useState } from 'react';
import { JDDraft } from '../types';
import { Copy, Check, RefreshCw, Download } from 'lucide-react';

interface Props {
  jd: string;
  draft: JDDraft;
  onRegenerate: () => void;
}

export default function JDOutput({ jd, draft, onRegenerate }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(jd);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([jd], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `JD_${draft.jobTitle || '职位描述'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
        <h2 className="text-sm font-semibold text-slate-700">📄 生成的JD</h2>
        <div className="flex gap-1">
          <button
            onClick={onRegenerate}
            className="p-2 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
            title="重新生成"
          >
            <RefreshCw size={16} />
          </button>
          <button
            onClick={handleCopy}
            className="p-2 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
            title="复制"
          >
            {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
          </button>
          <button
            onClick={handleDownload}
            className="p-2 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
            title="下载MD"
          >
            <Download size={16} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
        <div className="prose prose-sm max-w-none">
          {jd.split('\n').map((line, i) => {
            if (line.startsWith('# ')) {
              return <h1 key={i} className="text-2xl font-bold text-slate-800 mb-4">{line.slice(2)}</h1>;
            }
            if (line.startsWith('## ')) {
              return <h2 key={i} className="text-lg font-semibold text-primary-700 mt-6 mb-3 border-b border-primary-100 pb-1">{line.slice(3)}</h2>;
            }
            if (line.startsWith('- **')) {
              const match = line.match(/- \*\*(.+?)：\*\*\s*(.*)/);
              if (match) {
                return (
                  <div key={i} className="flex gap-2 py-1 text-sm">
                    <span className="text-slate-500 min-w-[80px]">{match[1]}</span>
                    <span className="text-slate-800 font-medium">{match[2]}</span>
                  </div>
                );
              }
            }
            if (line.match(/^\d+\./)) {
              return <p key={i} className="text-sm text-slate-700 py-0.5 pl-2">{line}</p>;
            }
            if (line.trim() === '') return <div key={i} className="h-2" />;
            return <p key={i} className="text-sm text-slate-700">{line}</p>;
          })}
        </div>
      </div>
    </div>
  );
}
