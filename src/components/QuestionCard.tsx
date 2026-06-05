import { Question } from '../types';
import { motion } from 'framer-motion';
import { ChevronLeft } from 'lucide-react';

interface Props {
  question: Question;
  selectedId?: string;
  onSelect: (questionId: string, optionId: string) => void;
  onBack: () => void;
  current: number;
  total: number;
}

export default function QuestionCard({ question, selectedId, onSelect, onBack, current, total }: Props) {
  const progress = (current / total) * 100;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Progress bar */}
      <div className="fixed top-0 left-0 right-0 z-50">
        <div className="h-1 bg-slate-100">
          <motion.div
            className="h-full bg-primary-500"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Header */}
      <div className="fixed top-1 left-0 right-0 z-40 px-6 py-4 flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-600 transition-colors"
        >
          <ChevronLeft size={16} />
          <span>返回</span>
        </button>
        <span className="text-sm text-slate-400 font-medium">
          {current} / {total}
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pt-16 pb-8">
        <div className="w-full max-w-xl">
          {/* Category badge */}
          <div className="inline-flex items-center px-3 py-1 bg-primary-50 text-primary-600 rounded-full text-xs font-medium mb-4">
            {question.category}
          </div>

          {/* Question */}
          <h2 className="text-2xl font-bold text-slate-800 mb-2 leading-snug">
            {question.title}
          </h2>
          {question.subtitle && (
            <p className="text-sm text-slate-400 mb-8">{question.subtitle}</p>
          )}
          {!question.subtitle && <div className="mb-8" />}

          {/* Options */}
          <div className="space-y-3">
            {question.options.map((opt, i) => {
              const isSelected = selectedId === opt.id;
              return (
                <motion.button
                  key={opt.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  onClick={() => onSelect(question.id, opt.id)}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all active:scale-[0.99] ${
                    isSelected
                      ? 'border-primary-500 bg-primary-50 shadow-md shadow-primary-100'
                      : 'border-slate-200 bg-white hover:border-primary-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {opt.emoji && (
                      <span className="text-xl mt-0.5 shrink-0">{opt.emoji}</span>
                    )}
                    <span className={`text-sm leading-relaxed ${
                      isSelected ? 'text-primary-700 font-medium' : 'text-slate-600'
                    }`}>
                      {opt.text}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
