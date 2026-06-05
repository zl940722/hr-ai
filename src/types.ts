export interface Question {
  id: string;
  category: string;       // 题目分类
  title: string;          // 问题标题
  subtitle?: string;      // 补充说明
  options: Option[];
}

export interface Option {
  id: string;
  text: string;           // 选项描述（长文本）
  emoji?: string;
  tags: string[];         // 用于JD生成的标签
}

export interface QuizResult {
  personaTitle: string;   // 如 "实战型门店操盘手"
  personaSummary: string; // 一段话描述
  strengths: string[];    // 核心能力画像
  jd: GeneratedJD;
}

export interface GeneratedJD {
  jobTitle: string;
  mission: string;
  responsibilities: string[];
  mustHaves: string[];
  niceToHaves: string[];
  cultureFit: string;
  growthPath: string;
}
