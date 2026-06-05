import { ClarifyStage, ChatMessage, JDDraft, QuickOption } from '../types';

export const EMPTY_DRAFT: JDDraft = {
  jobTitle: '',
  department: '',
  location: '',
  employmentType: '',
  responsibilities: [],
  mustHaves: [],
  niceToHaves: [],
  salaryRange: '',
  reportTo: '',
  teamSize: '',
  industry: '',
  notes: '',
};

interface QuestionDef {
  stage: ClarifyStage;
  question: string;
  field: keyof JDDraft;
  options?: QuickOption[];
  followUp?: (answer: string, draft: JDDraft) => { question: string; field: keyof JDDraft; options?: QuickOption[] } | null;
}

export const QUESTION_FLOW: QuestionDef[] = [
  // === 基本信息 ===
  {
    stage: 'basic',
    question: '好的，我们先从基本信息开始。请问你要招的职位名称是什么？',
    field: 'jobTitle',
  },
  {
    stage: 'basic',
    question: '这个岗位属于哪个部门或业务线？',
    field: 'department',
  },
  {
    stage: 'basic',
    question: '工作地点在哪里？',
    field: 'location',
    followUp: (answer, draft) => {
      if (answer.includes('香港') || answer.includes('HK')) {
        return {
          question: '香港岗位的话，需要候选人有香港身份/工作签证吗？',
          field: 'notes',
          options: [
            { label: '必须有香港身份', value: '需要香港身份' },
            { label: '需要工作签证', value: '需要工作签证' },
            { label: '不限', value: '不限身份' },
          ],
        };
      }
      return null;
    },
  },
  {
    stage: 'basic',
    question: '用工形式是什么？',
    field: 'employmentType',
    options: [
      { label: '全职', value: '全职' },
      { label: '兼职', value: '兼职' },
      { label: '合同制', value: '合同制' },
      { label: '外包', value: '外包' },
    ],
  },
  {
    stage: 'basic',
    question: '所属行业是什么？',
    field: 'industry',
    options: [
      { label: '餐饮', value: '餐饮' },
      { label: '零售', value: '零售' },
      { label: '互联网', value: '互联网' },
      { label: '金融', value: '金融' },
      { label: '制造', value: '制造' },
    ],
  },
  // === 岗位职责 ===
  {
    stage: 'responsibilities',
    question: '接下来聊聊岗位职责。这个岗位日常主要负责什么工作？\n\n可以用大白话说，比如"管门店运营、带团队、搞业绩"。',
    field: 'responsibilities',
  },
  {
    stage: 'responsibilities',
    question: '这个岗位需要管理团队吗？管几个人？',
    field: 'teamSize',
    options: [
      { label: '不带团队', value: '无管理' },
      { label: '1-5人', value: '1-5人' },
      { label: '5-20人', value: '5-20人' },
      { label: '20人以上', value: '20人以上' },
    ],
  },
  {
    stage: 'responsibilities',
    question: '这个岗位汇报给谁？',
    field: 'reportTo',
  },
  // === 必要条件 ===
  {
    stage: 'requirements',
    question: '现在聊聊硬性要求。你觉得候选人必须有哪些经验或技能才能胜任这个岗位？\n\n请列出最关键的2-3个，比如"必须有3年以上餐饮店长经验"。',
    field: 'mustHaves',
  },
  {
    stage: 'requirements',
    question: '学历有什么要求吗？',
    field: 'mustHaves',
    options: [
      { label: '不限学历', value: '学历不限' },
      { label: '大专及以上', value: '大专及以上' },
      { label: '本科及以上', value: '本科及以上' },
      { label: '硕士及以上', value: '硕士及以上' },
    ],
  },
  // === 加分项 ===
  {
    stage: 'niceToHave',
    question: '有没有"有就更好、没有也行"的加分项？\n\n比如特定证书、语言能力、行业资源等。',
    field: 'niceToHaves',
  },
  // === 薪资 ===
  {
    stage: 'compensation',
    question: '最后聊聊薪资。这个岗位的预算范围是多少？\n\n（月薪，税前）',
    field: 'salaryRange',
  },
];

// Parse user input for list fields (responsibilities, mustHaves, niceToHaves)
export function parseListInput(input: string): string[] {
  return input
    .split(/[,，、。\n;；]/)
    .map(s => s.trim())
    .filter(Boolean);
}

// Generate structured JD from draft
export function generateJD(draft: JDDraft): string {
  const lines: string[] = [];

  lines.push(`# ${draft.jobTitle}`);
  lines.push('');

  if (draft.department || draft.location || draft.employmentType) {
    lines.push('## 基本信息');
    if (draft.department) lines.push(`- **部门/业务线：** ${draft.department}`);
    if (draft.location) lines.push(`- **工作地点：** ${draft.location}`);
    if (draft.employmentType) lines.push(`- **用工形式：** ${draft.employmentType}`);
    if (draft.industry) lines.push(`- **行业：** ${draft.industry}`);
    if (draft.reportTo) lines.push(`- **汇报对象：** ${draft.reportTo}`);
    if (draft.teamSize) lines.push(`- **管理团队：** ${draft.teamSize}`);
    lines.push('');
  }

  if (draft.responsibilities.length > 0) {
    lines.push('## 岗位职责');
    draft.responsibilities.forEach((r: string, i: number) => {
      lines.push(`${i + 1}. ${r}`);
    });
    lines.push('');
  }

  if (draft.mustHaves.length > 0) {
    lines.push('## 任职要求');
    draft.mustHaves.forEach((r: string, i: number) => {
      lines.push(`${i + 1}. ${r}`);
    });
    lines.push('');
  }

  if (draft.niceToHaves.length > 0) {
    lines.push('## 加分项');
    draft.niceToHaves.forEach((r: string, i: number) => {
      lines.push(`${i + 1}. ${r}`);
    });
    lines.push('');
  }

  if (draft.salaryRange) {
    lines.push('## 薪资范围');
    lines.push(`${draft.salaryRange}`);
    lines.push('');
  }

  if (draft.notes) {
    lines.push('## 备注');
    lines.push(draft.notes);
    lines.push('');
  }

  return lines.join('\n');
}

// Get current question based on stage and progress
export function getCurrentQuestion(
  stage: ClarifyStage,
  questionIndex: number
): QuestionDef | null {
  const stageQuestions = QUESTION_FLOW.filter(q => q.stage === stage);
  if (questionIndex >= stageQuestions.length) return null;
  return stageQuestions[questionIndex];
}

export function getStageQuestions(stage: ClarifyStage): QuestionDef[] {
  return QUESTION_FLOW.filter(q => q.stage === stage);
}
