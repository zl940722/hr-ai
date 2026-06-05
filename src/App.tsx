import { useState, useRef, useEffect, useCallback } from 'react';
import { ChatMessage, JDDraft, ClarifyStage, STAGE_ORDER } from './types';
import { EMPTY_DRAFT, getStageQuestions, parseListInput, generateJD } from './logic/jdEngine';
import ChatPanel from './components/ChatPanel';
import JDOutput from './components/JDOutput';
import ProgressBar from './components/ProgressBar';

let msgId = 0;
const nextId = () => `msg-${++msgId}`;

const LIST_FIELDS: (keyof JDDraft)[] = ['responsibilities', 'mustHaves', 'niceToHaves'];

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState<JDDraft>({ ...EMPTY_DRAFT });
  const [stage, setStage] = useState<ClarifyStage>('welcome');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [generatedJD, setGeneratedJD] = useState('');
  const [showOutput, setShowOutput] = useState(false);
  const [isFollowUp, setIsFollowUp] = useState(false);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const addMsg = useCallback((role: 'ai' | 'user' | 'system', content: string, options?: ChatMessage['options']) => {
    setMessages(prev => [...prev, {
      id: nextId(), role, content, timestamp: Date.now(), options,
    }]);
  }, []);

  // Welcome - only show once
  const welcomeSent = useRef(false);
  useEffect(() => {
    if (welcomeSent.current) return;
    welcomeSent.current = true;
    addMsg('ai',
      '👋 你好！我是JD澄清助手。\n\n很多招聘需求一开始都比较模糊，我会通过几个问题帮你把职位描述梳理清楚，最终生成一份结构化的JD。\n\n整个过程大约3-5分钟，准备好了吗？',
      [{ label: '开始梳理', value: 'start' }]
    );
  }, [addMsg]);

  const askQuestion = useCallback((stg: ClarifyStage, qi: number) => {
    const qs = getStageQuestions(stg);
    if (qi < qs.length) {
      addMsg('ai', qs[qi].question, qs[qi].options);
    }
  }, [addMsg]);

  const goNextStage = useCallback((currentStage: ClarifyStage, currentDraft: JDDraft) => {
    const idx = STAGE_ORDER.indexOf(currentStage);
    const nextStage = STAGE_ORDER[idx + 1];
    if (!nextStage) return;

    if (nextStage === 'review') {
      setStage('review');
      setTimeout(() => {
        addMsg('ai',
          `好的，信息收集完毕！让我确认一下：\n\n` +
          `📋 **${currentDraft.jobTitle || '（待填）'}**\n` +
          `📍 ${currentDraft.location || '（待填）'} · ${currentDraft.employmentType || '（待填）'}\n` +
          `🏢 ${currentDraft.department || '（待填）'} · ${currentDraft.industry || '（待填）'}\n` +
          `👥 ${currentDraft.teamSize || '无管理'}\n` +
          `💰 ${currentDraft.salaryRange || '（待填）'}\n\n` +
          `确认无误就生成JD？还是有什么要补充的？`,
          [
            { label: '✅ 确认生成', value: 'confirm' },
            { label: '✏️ 我要补充', value: 'add' },
          ]
        );
      }, 500);
    } else {
      setStage(nextStage);
      setQuestionIndex(0);
      setTimeout(() => askQuestion(nextStage, 0), 500);
    }
  }, [addMsg, askQuestion]);

  const updateDraftField = useCallback((field: keyof JDDraft, value: string): JDDraft => {
    let newDraft: JDDraft;
    if (LIST_FIELDS.includes(field)) {
      const items = parseListInput(value);
      newDraft = { ...draftRef.current, [field]: [...(draftRef.current[field] as string[]), ...items] };
      setDraft(newDraft);
    } else {
      newDraft = { ...draftRef.current, [field]: value };
      setDraft(newDraft);
    }
    draftRef.current = newDraft;
    return newDraft;
  }, []);

  // Process the answer (both text input and option click go here)
  const processAnswer = useCallback((displayText: string, value: string) => {
    addMsg('user', displayText);

    // Welcome → start
    if (stage === 'welcome') {
      setStage('basic');
      setQuestionIndex(0);
      setTimeout(() => askQuestion('basic', 0), 500);
      return;
    }

    // Review stage
    if (stage === 'review') {
      const jd = generateJD(draftRef.current);
      setGeneratedJD(jd);
      setShowOutput(true);
      addMsg('ai', '✅ JD已生成！你可以在右侧查看和编辑。如果需要修改，我们可以继续调整。');
      setStage('output');
      return;
    }

    if (stage === 'output') return;

    // Get current question
    const questions = getStageQuestions(stage);
    const currentQ = questions[questionIndex];
    if (!currentQ) return;

    // Update draft
    const newDraft = updateDraftField(currentQ.field, value);

    // Check follow-up
    if (!isFollowUp && currentQ.followUp) {
      const fu = currentQ.followUp(value, newDraft);
      if (fu) {
        setIsFollowUp(true);
        setTimeout(() => addMsg('ai', fu.question, fu.options), 500);
        return;
      }
    }
    setIsFollowUp(false);

    // Next question or next stage
    const nextQI = questionIndex + 1;
    if (nextQI < questions.length) {
      setQuestionIndex(nextQI);
      setTimeout(() => askQuestion(stage, nextQI), 500);
    } else {
      goNextStage(stage, newDraft);
    }
  }, [stage, questionIndex, isFollowUp, addMsg, askQuestion, goNextStage, updateDraftField]);

  // Text input: display text = value
  const handleSend = useCallback((input: string) => {
    processAnswer(input, input);
  }, [processAnswer]);

  // Option click: display label, process value
  const handleOptionClick = useCallback((label: string, value: string) => {
    processAnswer(label, value);
  }, [processAnswer]);

  return (
    <div className="h-screen flex flex-col bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
            JD
          </div>
          <h1 className="text-lg font-semibold text-slate-800">JD澄清AI</h1>
          <span className="text-xs text-slate-400 hidden sm:inline">智能职位描述梳理</span>
        </div>
        <ProgressBar stage={stage} />
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className={`${showOutput ? 'w-1/2' : 'w-full'} flex flex-col transition-all duration-300`}>
          <ChatPanel
            messages={messages}
            onSend={handleSend}
            onOptionClick={handleOptionClick}
          />
        </div>
        {showOutput && (
          <div className="w-1/2 border-l border-slate-200 flex flex-col bg-white">
            <JDOutput jd={generatedJD} draft={draft} onRegenerate={() => {
              setGeneratedJD(generateJD(draft));
            }} />
          </div>
        )}
      </div>
    </div>
  );
}
