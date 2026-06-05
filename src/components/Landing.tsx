import { motion } from 'framer-motion';

interface Props {
  onStart: () => void;
}

export default function Landing({ onStart }: Props) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center max-w-lg"
      >
        {/* Icon */}
        <div className="w-20 h-20 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-lg shadow-primary-200">
          <span className="text-3xl">🎯</span>
        </div>

        {/* Title */}
        <h1 className="text-3xl font-bold text-slate-800 mb-3">
          你需要什么样的人？
        </h1>
        <p className="text-base text-slate-500 mb-2">
          10道选择题，帮你从模糊想法中梳理出清晰的岗位画像
        </p>
        <p className="text-sm text-slate-400 mb-10">
          无需专业知识，像做性格测试一样简单 · 约2分钟
        </p>

        {/* Start button */}
        <button
          onClick={onStart}
          className="px-10 py-4 bg-primary-600 text-white text-lg font-medium rounded-2xl hover:bg-primary-700 active:scale-[0.98] transition-all shadow-lg shadow-primary-200"
        >
          开始测试 →
        </button>

        {/* Trust signals */}
        <div className="flex items-center justify-center gap-6 mt-12 text-xs text-slate-400">
          <span>🔒 数据仅存本地</span>
          <span>⚡ 即时生成JD</span>
          <span>📋 可直接使用</span>
        </div>
      </motion.div>
    </div>
  );
}
