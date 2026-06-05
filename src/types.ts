export interface ChatMessage {
  id: string;
  role: 'ai' | 'user' | 'system';
  content: string;
  timestamp: number;
  options?: QuickOption[];
}

export interface QuickOption {
  label: string;
  value: string;
}

export interface JDDraft {
  jobTitle: string;
  department: string;
  location: string;
  employmentType: string;
  responsibilities: string[];
  mustHaves: string[];
  niceToHaves: string[];
  salaryRange: string;
  reportTo: string;
  teamSize: string;
  industry: string;
  notes: string;
}

export type ClarifyStage =
  | 'welcome'
  | 'basic'
  | 'responsibilities'
  | 'requirements'
  | 'niceToHave'
  | 'compensation'
  | 'review'
  | 'output';

export const STAGE_LABELS: Record<ClarifyStage, string> = {
  welcome: '开始',
  basic: '基本信息',
  responsibilities: '岗位职责',
  requirements: '必要条件',
  niceToHave: '加分项',
  compensation: '薪资福利',
  review: '确认',
  output: '生成JD',
};

export const STAGE_ORDER: ClarifyStage[] = [
  'welcome', 'basic', 'responsibilities', 'requirements', 'niceToHave', 'compensation', 'review', 'output'
];
