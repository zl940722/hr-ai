import { ClarifyStage, STAGE_ORDER, STAGE_LABELS } from '../types';
import { Check } from 'lucide-react';

interface Props {
  stage: ClarifyStage;
}

export default function ProgressBar({ stage }: Props) {
  const progressStages = STAGE_ORDER.filter(s => s !== 'welcome' && s !== 'output');
  const progressIdx = progressStages.indexOf(stage as any);

  return (
    <div className="hidden md:flex items-center gap-1">
      {progressStages.map((s, i) => {
        const isActive = s === stage;
        const isDone = progressIdx > i || stage === 'output';
        return (
          <div key={s} className="flex items-center">
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
              isActive
                ? 'bg-primary-100 text-primary-700'
                : isDone
                ? 'bg-green-50 text-green-600'
                : 'bg-slate-100 text-slate-400'
            }`}>
              {isDone ? (
                <Check size={12} />
              ) : (
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                  isActive ? 'bg-primary-600 text-white' : 'bg-slate-300 text-white'
                }`}>
                  {i + 1}
                </span>
              )}
              <span className="hidden lg:inline">{STAGE_LABELS[s]}</span>
            </div>
            {i < progressStages.length - 1 && (
              <div className={`w-4 h-px mx-0.5 ${isDone ? 'bg-green-300' : 'bg-slate-200'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
