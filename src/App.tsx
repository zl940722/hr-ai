import { useState, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { questions } from './logic/questions';
import { generateResult } from './logic/resultEngine';
import { QuizResult } from './types';
import Landing from './components/Landing';
import QuestionCard from './components/QuestionCard';
import ResultPage from './components/ResultPage';
import BasicInfoForm from './components/BasicInfoForm';

type Screen = 'landing' | 'quiz' | 'basicInfo' | 'result';

export default function App() {
  const [screen, setScreen] = useState<Screen>('landing');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [basicInfo, setBasicInfo] = useState({ jobTitle: '', location: '', salary: '' });

  // Debug: ?demo=1 skips to result page
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('demo')) {
      const demoAnswers: Record<string, string> = {};
      questions.forEach(q => { demoAnswers[q.id] = q.options[0].id; });
      const info = { jobTitle: '香港店长', location: '香港', salary: '30-50K' };
      setBasicInfo(info);
      const r = generateResult(demoAnswers);
      r.jd.jobTitle = info.jobTitle;
      setResult(r);
      setScreen('result');
    }
  }, []);

  const handleStart = useCallback(() => {
    setScreen('quiz');
    setCurrentIndex(0);
    setAnswers({});
  }, []);

  const handleSelect = useCallback((questionId: string, optionId: string) => {
    const newAnswers = { ...answers, [questionId]: optionId };
    setAnswers(newAnswers);

    // Auto advance after short delay
    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(prev => prev + 1);
      } else {
        // Quiz done → basic info
        setScreen('basicInfo');
      }
    }, 400);
  }, [answers, currentIndex]);

  const handleBack = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    } else {
      setScreen('landing');
    }
  }, [currentIndex]);

  const handleBasicInfoSubmit = useCallback((info: typeof basicInfo) => {
    setBasicInfo(info);
    const r = generateResult(answers);
    r.jd.jobTitle = info.jobTitle;
    setResult(r);
    setScreen('result');
  }, [answers]);

  const handleRestart = useCallback(() => {
    setScreen('landing');
    setCurrentIndex(0);
    setAnswers({});
    setResult(null);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <AnimatePresence mode="wait">
        {screen === 'landing' && (
          <motion.div key="landing" exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <Landing onStart={handleStart} />
          </motion.div>
        )}

        {screen === 'quiz' && (
          <motion.div
            key={`q-${currentIndex}`}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.3 }}
          >
            <QuestionCard
              question={questions[currentIndex]}
              selectedId={answers[questions[currentIndex].id]}
              onSelect={handleSelect}
              onBack={handleBack}
              current={currentIndex + 1}
              total={questions.length}
            />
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
