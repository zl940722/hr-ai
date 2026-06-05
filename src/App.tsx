import { useState, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Question } from './types';
import {
  coreQuestions,
  detectCategory,
  getCategoryQuestions,
  CATEGORY_LABELS,
  JobCategory,
} from './logic/questions';
import { generateResult } from './logic/resultEngine';
import { QuizResult } from './types';
import Landing from './components/Landing';
import QuestionCard from './components/QuestionCard';
import ResultPage from './components/ResultPage';
import BasicInfoForm from './components/BasicInfoForm';
import { Loader2, Sparkles } from 'lucide-react';

type Screen = 'landing' | 'quiz' | 'aiLoading' | 'basicInfo' | 'result';

export default function App() {
  const [screen, setScreen] = useState<Screen>('landing');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [basicInfo, setBasicInfo] = useState({ jobTitle: '', location: '', salary: '' });

  // Dynamic question list: starts with core, grows with category + AI
  const [questionList, setQuestionList] = useState<Question[]>([...coreQuestions]);
  const [category, setCategory] = useState<JobCategory | null>(null);

  // Debug: ?demo=1 skips to result page
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('demo')) {
      const demoAnswers: Record<string, string> = {};
      // Fill with first option from all static questions
      [...coreQuestions].forEach(q => { demoAnswers[q.id] = q.options[0].id; });
      const info = { jobTitle: '香港店长', location: '香港', salary: '30-50K' };
      setBasicInfo(info);
      const allQ = [
        ...coreQuestions,
        ...getCategoryQuestions('management'),
      ];
      allQ.forEach(q => { if (!demoAnswers[q.id]) demoAnswers[q.id] = q.options[0].id; });
      const r = generateResult(demoAnswers, allQ);
      r.jd.jobTitle = info.jobTitle;
      setResult(r);
      setScreen('result');
    }
  }, []);

  const handleStart = useCallback(() => {
    setScreen('quiz');
    setCurrentIndex(0);
    setAnswers({});
    setQuestionList([...coreQuestions]);
    setCategory(null);
    setResult(null);
  }, []);

  const handleSelect = useCallback(async (questionId: string, optionId: string) => {
    const newAnswers = { ...answers, [questionId]: optionId };
    setAnswers(newAnswers);

    const isCoreLast = currentIndex === coreQuestions.length - 1; // After q3
    const isCategoryLast = category
      ? currentIndex === coreQuestions.length + getCategoryQuestions(category).length - 1
      : currentIndex === 5; // fallback: after q6

    // Phase 1→2: After core questions (q3), detect category and append category questions
    if (isCoreLast) {
      const detectedCategory = detectCategory(newAnswers);
      setCategory(detectedCategory);
      const catQuestions = getCategoryQuestions(detectedCategory);
      setQuestionList([...coreQuestions, ...catQuestions]);

      setTimeout(() => {
        setCurrentIndex(prev => prev + 1);
      }, 400);
      return;
    }

    // Phase 2→3: After category questions (q6), call AI for dynamic questions
    if (isCategoryLast) {
      // Show loading screen
      setTimeout(() => {
        setScreen('aiLoading');
        // Fetch AI questions
        fetchAIQuestions(newAnswers, detectedCategoryRef.current || category!).then(aiQuestions => {
          if (aiQuestions.length > 0) {
            const catQuestions = getCategoryQuestions(detectedCategoryRef.current || category!);
            setQuestionList([...coreQuestions, ...catQuestions, ...aiQuestions]);
          }
          setScreen('quiz');
          setCurrentIndex(prev => prev + 1);
        });
      }, 400);
      return;
    }

    // Phase 3→end: After all questions, go to basicInfo
    const totalQuestions = questionList.length;
    if (currentIndex >= totalQuestions - 1) {
      setTimeout(() => {
        setScreen('basicInfo');
      }, 400);
      return;
    }

    // Normal advance
    setTimeout(() => {
      setCurrentIndex(prev => prev + 1);
    }, 400);
  }, [answers, currentIndex, category, questionList.length]);

  // Ref to track detected category across async operations
  const detectedCategoryRef = { current: category };
  useEffect(() => { detectedCategoryRef.current = category; }, [category]);

  const handleBack = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    } else {
      setScreen('landing');
    }
  }, [currentIndex]);

  const handleBasicInfoSubmit = useCallback((info: typeof basicInfo) => {
    setBasicInfo(info);
    const r = generateResult(answers, questionList);
    r.jd.jobTitle = info.jobTitle;
    setResult(r);
    setScreen('result');
  }, [answers, questionList]);

  const handleRestart = useCallback(() => {
    setScreen('landing');
    setCurrentIndex(0);
    setAnswers({});
    setQuestionList([...coreQuestions]);
    setCategory(null);
    setResult(null);
  }, []);

  // Fetch AI-generated questions from backend
  const fetchAIQuestions = async (
    currentAnswers: Record<string, string>,
    cat: JobCategory
  ): Promise<Question[]> => {
    try {
      // Build answer summary for the API
      const answerSummary = questionList.map(q => {
        const selectedId = currentAnswers[q.id];
        const selectedOpt = q.options.find(o => o.id === selectedId);
        return {
          questionId: q.id,
          questionText: q.title,
          selectedText: selectedOpt?.text || '',
          tags: selectedOpt?.tags || [],
        };
      });

      const res = await fetch('http://localhost:3271/api/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: answerSummary,
          category: cat,
          categoryLabel: CATEGORY_LABELS[cat],
        }),
      });

      const json = await res.json();
      if (json.success && json.questions) {
        return json.questions as Question[];
      }
    } catch (err: any) {
      console.warn('[AI Questions] Failed, using fallback:', err.message);
    }

    // Use local fallback questions (defined inline)
    return getFallbackAIQuestions();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <AnimatePresence mode="wait">
        {screen === 'landing' && (
          <motion.div key="landing" exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <Landing onStart={handleStart} />
          </motion.div>
        )}

        {screen === 'quiz' && questionList[currentIndex] && (
          <motion.div
            key={`q-${currentIndex}-${questionList[currentIndex].id}`}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.3 }}
          >
            <QuestionCard
              question={questionList[currentIndex]}
              selectedId={answers[questionList[currentIndex].id]}
              onSelect={handleSelect}
              onBack={handleBack}
              current={currentIndex + 1}
              total={questionList.length}
            />
          </motion.div>
        )}

        {screen === 'aiLoading' && (
          <motion.div
            key="aiLoading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-screen flex flex-col items-center justify-center px-6"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Sparkles className="w-12 h-12 text-primary-500 mb-6" />
            </motion.div>
            <h2 className="text-xl font-semibold text-slate-800 mb-2">AI正在深度分析你的需求...</h2>
            <p className="text-sm text-slate-500 text-center max-w-sm">
              根据你的回答，AI正在生成针对性的追问，帮你发现招聘需求中可能存在的盲点
            </p>
            <div className="mt-6 flex items-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>预计3-5秒</span>
            </div>
          </motion.div>
        )}

        {screen === 'basicInfo' && (
          <motion.div
            key="basicInfo"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.3 }}
          >
            <BasicInfoForm
              initialValues={basicInfo}
              onSubmit={handleBasicInfoSubmit}
            />
          </motion.div>
        )}

        {screen === 'result' && result && (
          <motion.div
            key="result"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <ResultPage result={result} basicInfo={basicInfo} onRestart={handleRestart} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Fallback AI questions when backend is unavailable
function getFallbackAIQuestions(): Question[] {
  return [
    {
      id: 'ai_q7',
      category: '矛盾探测',
      title: '你描述的理想候选人同时具备"开拓能力"和"管理经验"，现实中这两类人差异很大——如果只能优先一个？',
      subtitle: '很多需求方都想找"又能打又能管"的人，但这类人极少且极贵',
      options: [
        { id: 'ai_q7_a', emoji: '⚔️', text: '优先能打：先把业务跑起来，管理能力可以后补', tags: ['业务能力优先', '先战后管'] },
        { id: 'ai_q7_b', emoji: '👔', text: '优先能管：团队不能乱，业务可以慢慢摸索', tags: ['管理能力优先', '稳定性'] },
        { id: 'ai_q7_c', emoji: '💰', text: '两个都要，预算可以往上加', tags: ['不妥协', '高预算'] },
      ],
    },
    {
      id: 'ai_q8',
      category: '现实校准',
      title: '如果3个月内招不到完全匹配的人，你最愿意在哪个条件上让步？',
      subtitle: '招人是双向选择，有时候需要调整预期',
      options: [
        { id: 'ai_q8_a', emoji: '📅', text: '放宽经验要求：找个潜力股培养，但底子要好', tags: ['接受潜力型', '培养意愿'] },
        { id: 'ai_q8_b', emoji: '💰', text: '提高薪资预算：用溢价吸引更优秀的人', tags: ['愿意加薪', '人才溢价'] },
        { id: 'ai_q8_c', emoji: '🏗️', text: '拆分岗位：找两个人互补，而不是找一个全能选手', tags: ['岗位拆分', '团队互补'] },
        { id: 'ai_q8_d', emoji: '⏰', text: '延长招聘周期：宁可多等，也不降低标准', tags: ['不妥协', '宁缺毋滥'] },
      ],
    },
    {
      id: 'ai_q9',
      category: '隐性需求',
      title: '有没有一些"不会写在JD上但心里其实很在意"的要求？',
      subtitle: '诚实面对，这些隐性要求往往是真正的筛选标准',
      options: [
        { id: 'ai_q9_a', emoji: '🏢', text: '公司背景：最好来自头部企业或知名公司', tags: ['大厂背景', '品牌背书'] },
        { id: 'ai_q9_b', emoji: '🎓', text: '学历/专业：需要特定学历背景才放心', tags: ['学历门槛', '专业对口'] },
        { id: 'ai_q9_c', emoji: '🌍', text: '地域/语言：特定地区或语言能力是硬性要求', tags: ['地域限制', '语言能力'] },
        { id: 'ai_q9_d', emoji: '✅', text: '没有特别的隐性要求，能力到位就行', tags: ['开放心态', '能力导向'] },
      ],
    },
    {
      id: 'ai_q10',
      category: '取舍决策',
      title: '如果面前有两个候选人，你会选谁？',
      subtitle: '没有完美的人，这个选择暴露你真正的优先级',
      options: [
        { id: 'ai_q10_a', emoji: '🦁', text: 'A：经验丰富、来了就能干，但对你的行业没热情', tags: ['经验优先', '能力导向'] },
        { id: 'ai_q10_b', emoji: '🔥', text: 'B：经验差一些但极度渴望这个机会，冲劲十足', tags: ['热情优先', '潜力导向'] },
        { id: 'ai_q10_c', emoji: '🤷', text: '得面试了才知道，光看这些描述没法选', tags: ['面试驱动', '实际验证'] },
      ],
    },
  ];
}
