import { useState } from 'react';
import { motion } from 'framer-motion';

interface Props {
  initialValues: { jobTitle: string; location: string; salary: string };
  onSubmit: (info: { jobTitle: string; location: string; salary: string }) => void;
}

export default function BasicInfoForm({ initialValues, onSubmit }: Props) {
  const [jobTitle, setJobTitle] = useState(initialValues.jobTitle);
  const [location, setLocation] = useState(initialValues.location);
  const [salary, setSalary] = useState(initialValues.salary);

  const canSubmit = jobTitle.trim().length > 0;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <span className="text-3xl mb-4 block">✨</span>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">最后一步</h2>
          <p className="text-sm text-slate-400">补充基本信息，马上生成你的岗位画像和JD</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1.5">
              职位名称 <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={jobTitle}
              onChange={e => setJobTitle(e.target.value)}
              placeholder="如：香港店长、增长运营负责人"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1.5">
              工作地点
            </label>
            <input
              type="text"
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="如：上海、香港、远程"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1.5">
              薪资预算（月薪）
            </label>
            <input
              type="text"
              value={salary}
              onChange={e => setSalary(e.target.value)}
              placeholder="如：25-40K"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        </div>

        <button
          onClick={() => onSubmit({ jobTitle, location, salary })}
          disabled={!canSubmit}
          className="w-full mt-8 py-4 bg-primary-600 text-white font-medium rounded-2xl hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
        >
          生成岗位画像 →
        </button>
      </motion.div>
    </div>
  );
}
