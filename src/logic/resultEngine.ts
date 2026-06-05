import { QuizResult, GeneratedJD } from '../types';
import { questions } from './questions';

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

export function generateResult(answers: AnswerMap): QuizResult {
  // Collect all tags from selected options
  const allTags: string[] = [];
  const selectedOptions: { questionId: string; optionId: string; tags: string[]; text: string }[] = [];

  for (const q of questions) {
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
  const jd = generateJDFromAnswers(answers, allTags, selectedOptions);

  // Count tag frequencies for summary
  const tagFreq: Record<string, number> = {};
  allTags.forEach(t => { tagFreq[t] = (tagFreq[t] || 0) + 1; });
  const topTags = Object.entries(tagFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([tag]) => tag);

  const personaSummary = `根据你对10个关键维度的选择，这个岗位最适合的是一位**${persona.title}**。\n\n核心关键词：${topTags.join(' · ')}`;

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

  // q1_mission
  if (answers.q1_mission === 'q1_a') scores.pioneer += 2;
  if (answers.q1_mission === 'q1_b') scores.driver += 2;
  if (answers.q1_mission === 'q1_c') scores.builder += 2;
  if (answers.q1_mission === 'q1_d') scores.stabilizer += 2;

  // q2_rhythm
  if (answers.q2_rhythm === 'q2_a') scores.driver += 1;
  if (answers.q2_rhythm === 'q2_c') scores.strategist += 1;
  if (answers.q2_rhythm === 'q2_d') scores.innovator += 1;

  // q4_first3m
  if (answers.q4_first3m === 'q4_b') scores.driver += 1;
  if (answers.q4_first3m === 'q4_c') scores.builder += 1;
  if (answers.q4_first3m === 'q4_a') scores.strategist += 1;

  // q5_challenge
  if (answers.q5_challenge === 'q5_a') scores.pioneer += 1;
  if (answers.q5_challenge === 'q5_d') scores.innovator += 1;
  if (answers.q5_challenge === 'q5_c') scores.driver += 1;

  // q7_authority
  if (answers.q7_authority === 'q7_a') scores.pioneer += 1;
  if (answers.q7_authority === 'q7_c') scores.stabilizer += 1;

  // q9_persona
  if (answers.q9_persona === 'q9_b') scores.innovator += 1;
  if (answers.q9_persona === 'q9_d') scores.pioneer += 1;
  if (answers.q9_persona === 'q9_a') scores.driver += 1;

  // Find highest
  const max = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return max[0];
}

function generateJDFromAnswers(
  answers: AnswerMap,
  allTags: string[],
  selectedOptions: { questionId: string; optionId: string; tags: string[]; text: string }[]
): GeneratedJD {
  const getOpt = (qId: string) => {
    const q = questions.find(q => q.id === qId);
    if (!q) return null;
    return q.options.find(o => o.id === answers[qId]);
  };

  const mission = getOpt('q1_mission')?.text || '';
  const rhythm = getOpt('q2_rhythm')?.text || '';
  const team = getOpt('q3_team')?.text || '';
  const first3m = getOpt('q4_first3m')?.text || '';
  const challenge = getOpt('q5_challenge')?.text || '';
  const priority = getOpt('q6_priority')?.text || '';
  const authority = getOpt('q7_authority')?.text || '';
  const growth = getOpt('q8_growth')?.text || '';
  const persona = getOpt('q9_persona')?.text || '';
  const culture = getOpt('q10_culture')?.text || '';

  return {
    jobTitle: '', // Filled by user later
    mission: `${mission}。${rhythm}`,
    responsibilities: [
      mission,
      team ? `团队管理：${team}` : '',
      challenge ? `应对挑战：${challenge}` : '',
      authority ? `决策方式：${authority}` : '',
    ].filter(Boolean),
    mustHaves: [
      priority,
      ...(getOpt('q5_challenge')?.tags || []),
    ],
    niceToHaves: [
      persona,
    ],
    cultureFit: culture || '',
    growthPath: growth || '',
  };
}
