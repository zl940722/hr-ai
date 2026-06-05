import { QuizResult, GeneratedJD, Question } from '../types';
import { allStaticQuestions } from './questions';

// Map answer IDs to persona dimensions
interface AnswerMap {
  [questionId: string]: string; // optionId
}

const PERSONA_ARCHETYPES: Record<string, { title: string; emoji: string }> = {
  'pioneer': { title: '开拓型操盘手', emoji: '🚀' },
  'builder': { title: '体系搭建者', emoji: '🏗️' },
  'driver': { title: '业绩驱动者', emoji: '📈' },
  'strategist': { title: '战略型管理者', emoji: '🧠' },
  'stabilizer': { title: '稳健守护者', emoji: '🛡️' },
  'innovator': { title: '创新破局者', emoji: '💡' },
};

export function generateResult(answers: AnswerMap, currentQuestions?: Question[]): QuizResult {
  // Use provided questions or fall back to all static questions for lookup
  const lookupQuestions = currentQuestions || allStaticQuestions;

  // Collect all tags from selected options
  const allTags: string[] = [];
  const selectedOptions: { questionId: string; optionId: string; tags: string[]; text: string }[] = [];

  for (const q of lookupQuestions) {
    const selectedId = answers[q.id];
    if (selectedId) {
      const opt = q.options.find(o => o.id === selectedId);
      if (opt) {
        allTags.push(...opt.tags);
        selectedOptions.push({
          questionId: q.id,
          optionId: selectedId,
          tags: opt.tags,
          text: opt.text,
        });
      }
    }
  }

  // Determine archetype
  const archetype = determineArchetype(answers);
  const persona = PERSONA_ARCHETYPES[archetype];

  // Generate JD sections
  const jd = generateJDFromAnswers(answers, allTags, selectedOptions, lookupQuestions);

  // Count tag frequencies for summary
  const tagFreq: Record<string, number> = {};
  allTags.forEach(t => { tagFreq[t] = (tagFreq[t] || 0) + 1; });
  const topTags = Object.entries(tagFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([tag]) => tag);

  const totalQ = lookupQuestions.filter(q => answers[q.id]).length;
  const personaSummary = `根据你对${totalQ}个关键维度的选择，这个岗位最适合的是一位**${persona.title}**。\n\n核心关键词：${topTags.join(' · ')}`;

  return {
    personaTitle: `${persona.emoji} ${persona.title}`,
    personaSummary,
    strengths: topTags,
    jd,
  };
}

function determineArchetype(answers: AnswerMap): string {
  let scores: Record<string, number> = {
    pioneer: 0, builder: 0, driver: 0,
    strategist: 0, stabilizer: 0, innovator: 0,
  };

  // q1_mission (core)
  if (answers.q1_mission === 'q1_a') scores.pioneer += 2;
  if (answers.q1_mission === 'q1_b') scores.driver += 2;
  if (answers.q1_mission === 'q1_c') scores.builder += 2;
  if (answers.q1_mission === 'q1_d') scores.stabilizer += 2;

  // q2_rhythm (core)
  if (answers.q2_rhythm === 'q2_a') scores.driver += 1;
  if (answers.q2_rhythm === 'q2_c') scores.strategist += 1;
  if (answers.q2_rhythm === 'q2_d') scores.innovator += 1;

  // q3_team (core)
  if (answers.q3_team === 'q3_a') scores.pioneer += 1;
  if (answers.q3_team === 'q3_c') scores.strategist += 1;
  if (answers.q3_team === 'q3_d') scores.stabilizer += 1;

  // Category questions signals
  // Startup
  if (answers.cat_risk === 'cat_risk_a') scores.pioneer += 1;
  if (answers.cat_solo === 'cat_solo_a') scores.pioneer += 1;
  if (answers.cat_speed === 'cat_speed_a') scores.driver += 1;

  // Growth
  if (answers.cat_target === 'cat_target_a') scores.driver += 1;
  if (answers.cat_method === 'cat_method_a') scores.innovator += 1;
  if (answers.cat_method === 'cat_method_d') scores.builder += 1;

  // Management
  if (answers.cat_style === 'cat_style_a') scores.driver += 1;
  if (answers.cat_style === 'cat_style_b') scores.stabilizer += 1;
  if (answers.cat_style === 'cat_style_d') scores.strategist += 1;
  if (answers.cat_cross === 'cat_cross_a') scores.strategist += 1;

  // Sales
  if (answers.cat_deal === 'cat_deal_a') scores.stabilizer += 1;
  if (answers.cat_hunt === 'cat_hunt_a') scores.pioneer += 1;
  if (answers.cat_hunt === 'cat_hunt_b') scores.stabilizer += 1;

  // AI dynamic questions signals
  if (answers.ai_q7 === 'ai_q7_c') scores.driver += 1; // 不妥协
  if (answers.ai_q8 === 'ai_q8_a') scores.pioneer += 1; // 接受潜力型
  if (answers.ai_q8 === 'ai_q8_c') scores.innovator += 1; // 岗位拆分
  if (answers.ai_q10 === 'ai_q10_b') scores.pioneer += 1; // 热情优先

  // Find highest
  const max = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return max[0];
}

function generateJDFromAnswers(
  answers: AnswerMap,
  allTags: string[],
  selectedOptions: { questionId: string; optionId: string; tags: string[]; text: string }[],
  questions: Question[]
): GeneratedJD {
  const getOpt = (qId: string) => {
    const q = questions.find(q => q.id === qId);
    if (!q) {
      // Also search allStaticQuestions as fallback
      const fallback = allStaticQuestions.find(q => q.id === qId);
      if (!fallback) return null;
      return fallback.options.find(o => o.id === answers[qId]);
    }
    return q.options.find(o => o.id === answers[qId]);
  };

  const mission = getOpt('q1_mission')?.text || '';
  const rhythm = getOpt('q2_rhythm')?.text || '';
  const team = getOpt('q3_team')?.text || '';
  const priority = getOpt('q6_priority')?.text || '';
  const authority = getOpt('q7_authority')?.text || '';
  const growth = getOpt('q8_growth')?.text || '';
  const persona = getOpt('q9_persona')?.text || '';
  const culture = getOpt('q10_culture')?.text || '';

  // Category-specific context
  const catFirst = selectedOptions.find(o => o.questionId.startsWith('cat_'));
  const catContext = catFirst?.text || '';

  // AI question insights
  const aiInsights = selectedOptions
    .filter(o => o.questionId.startsWith('ai_'))
    .map(o => o.text);

  return {
    jobTitle: '',
    mission: `${mission}。${rhythm}`,
    responsibilities: [
      mission,
      team ? `团队管理：${team}` : '',
      catContext ? `核心要求：${catContext}` : '',
      authority ? `决策方式：${authority}` : '',
    ].filter(Boolean),
    mustHaves: [
      priority || '具备核心业务能力',
      ...aiInsights.slice(0, 2),
    ].filter(Boolean),
    niceToHaves: [
      persona,
      ...aiInsights.slice(2),
    ].filter(Boolean),
    cultureFit: culture || '',
    growthPath: growth || '',
  };
}
