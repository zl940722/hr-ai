import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

// Read DASHSCOPE_API_KEY from .env
function getApiKey(): string {
  // Try env first
  if (process.env.DASHSCOPE_API_KEY) return process.env.DASHSCOPE_API_KEY;
  
  // Try hermes .env
  const envPath = path.join(process.env.HOME || '', '.hermes', '.env');
  try {
    const content = fs.readFileSync(envPath, 'utf-8');
    const match = content.match(/DASHSCOPE_API_KEY=(.+)/);
    if (match) return match[1].trim();
  } catch {}
  
  return '';
}

interface AIReportInput {
  jobTitle: string;
  location: string;
  salary: string;
  personaTitle: string;
  strengths: string[];
  jd: {
    mission: string;
    responsibilities: string[];
    mustHaves: string[];
    niceToHaves: string[];
    cultureFit: string;
    growthPath: string;
  };
  marketData: {
    totalJobs: number;
    salaryMedian: number;
    salaryMin: number;
    salaryMax: number;
    competitors: { company: string; count: number }[];
  };
}

export async function generateAIReport(input: AIReportInput): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return generateLocalReport(input);
  }

  const prompt = buildPrompt(input);

  try {
    const response = await axios.post(
      'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
      {
        model: 'qwen-plus',
        messages: [
          {
            role: 'system',
            content: `你是一位资深的HR咨询顾问，擅长分析招聘需求与市场现实的匹配度。
你的风格：专业但直白，敢于指出问题，给出可操作的建议。
用数据说话，避免空泛的套话。`
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    );

    const content = response.data.choices?.[0]?.message?.content;
    if (content) return content;
    
    console.warn('[AI Report] Empty response, falling back to local');
    return generateLocalReport(input);
  } catch (err: any) {
    console.error('[AI Report] API error:', err.message);
    return generateLocalReport(input);
  }
}

function buildPrompt(input: AIReportInput): string {
  return `请根据以下信息，生成一份简洁的「招聘市场诊断报告」。

## 岗位信息
- 职位：${input.jobTitle}
- 地点：${input.location}
- 预算薪资：${input.salary}
- 岗位画像：${input.personaTitle}
- 核心关键词：${input.strengths.join('、')}

## 岗位定位
- 使命：${input.jd.mission}
- 核心职责：${input.jd.responsibilities.join('；')}
- 必备条件：${input.jd.mustHaves.join('；')}
- 加分项：${input.jd.niceToHaves.join('；')}
- 文化匹配：${input.jd.cultureFit}

## 市场数据
- 市场上相似岗位数量：${input.marketData.totalJobs}个
- 市场薪资范围：${input.marketData.salaryMin}K - ${input.marketData.salaryMax}K
- 市场薪资中位数：${input.marketData.salaryMedian}K
- 竞品公司：${input.marketData.competitors.slice(0, 5).map(c => `${c.company}(${c.count}个在招)`).join('、')}

## 输出要求
请用以下结构输出（控制在600字以内）：

### 🎯 岗位定位评估
（1-2句总结这个岗位的核心定位和难度）

### 💰 薪资竞争力
（对比预算与市场数据，明确指出差距或优势）

### 👥 人才供给分析
（供给量是否充足，竞争是否激烈）

### ⚠️ 潜在风险
（列出1-3个可能导致招不到人的风险点）

### 💡 优化建议
（给出2-3条具体的、可操作的建议，帮助提高招聘成功率）`;
}

// Local fallback when API is unavailable
function generateLocalReport(input: AIReportInput): string {
  const { salary, marketData, jobTitle, location } = input;
  const budgetMatch = salary.match(/(\d+)[-~](\d+)/);
  const budgetMid = budgetMatch ? (parseInt(budgetMatch[1]) + parseInt(budgetMatch[2])) / 2 : 0;
  const salaryGap = marketData.salaryMedian - budgetMid;
  const salaryGapPct = marketData.salaryMedian > 0 ? Math.round(Math.abs(salaryGap) / marketData.salaryMedian * 100) : 0;

  let salaryVerdict = '';
  if (salaryGap > 3) {
    salaryVerdict = `⚠️ 你的预算中位数（${budgetMid}K）低于市场中位数（${marketData.salaryMedian}K）约${salaryGapPct}%，竞争力偏弱。`;
  } else if (salaryGap < -3) {
    salaryVerdict = `✅ 你的预算（${salary}）高于市场中位数（${marketData.salaryMedian}K），有吸引力。`;
  } else {
    salaryVerdict = `👍 你的预算（${salary}）与市场基本持平。`;
  }

  return `### 🎯 岗位定位评估
${jobTitle}（${location}）是一个需要${input.strengths.slice(0, 3).join('、')}能力的岗位。根据市场数据，这类人才在${location}有一定供给，但竞争激烈。

### 💰 薪资竞争力
${salaryVerdict}
市场薪资分布：${marketData.salaryMin}K - ${marketData.salaryMax}K，中位数${marketData.salaryMedian}K。

### 👥 人才供给分析
当前市场上有${marketData.totalJobs}个相似岗位在招。${marketData.competitors.length > 0 ? `竞品${marketData.competitors.slice(0, 3).map(c => c.company).join('、')}等也在抢人。` : ''}
${marketData.totalJobs < 10 ? '供给偏少，建议放宽条件或扩大搜索范围。' : '供给相对充足，但优质候选人会被多家争抢。'}

### ⚠️ 潜在风险
1. 薪资竞争力不足可能导致候选人接受率偏低
2. 多家竞品同时在招，招聘周期可能拉长
3. 岗位核心要求（${input.jd.mustHaves.slice(0, 2).join('、')}）叠加后，符合条件的人才池会进一步缩小

### 💡 优化建议
1. ${salaryGap > 0 ? `建议将薪资预算上调至${marketData.salaryMedian - 2}-${marketData.salaryMedian + 5}K区间` : '薪资有竞争力，可在福利和成长空间上做差异化包装'}
2. 突出岗位独特卖点：如成长路径、团队文化、业务前景
3. 考虑适当放宽非核心要求（如${input.jd.niceToHaves[0] || '加分项'}），扩大候选人池`;
}
