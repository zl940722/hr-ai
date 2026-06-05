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
            content: `你是一位资深HR猎头顾问，专门帮企业"打脸"不切实际的招聘需求。
风格：极其简洁、数据驱动、直言不讳。像跟朋友聊天一样说大实话。
绝对不要用markdown标题、不要用emoji、不要分段。一段话搞定，控制在200字以内。`
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 500,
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
  return `根据以下信息，用一段话（200字以内）告诉需求方这个岗位现不现实。

岗位：${input.jobTitle}（${input.location}）
画像：${input.personaTitle}，核心标签：${input.strengths.join('、')}
必备条件：${input.jd.mustHaves.join('；')}
预算薪资：${input.salary}
市场在招：${input.marketData.totalJobs}个类似岗位
市场薪资：${input.marketData.salaryMin}K-${input.marketData.salaryMax}K，中位数${input.marketData.salaryMedian}K
竞品在招：${input.marketData.competitors.slice(0, 5).map(c => `${c.company}(${c.count}个)`).join('、') || '暂无明确竞品数据'}

输出格式参考（严格模仿这个风格，不要加任何标题或分段）：
根据你的选择，这个岗位需要[开拓型+0-1经验+香港本地化]的人才。市场扫描发现：类似岗位供给全港仅47个在招；薪资中位数42K，你的预算30-50K偏低；竞品在招：海底捞(3个)、蜜雪冰城(2个)。建议：薪资上调至40-55K，或放宽"必须有香港身份"要求。`;
}

// Local fallback when API is unavailable
function generateLocalReport(input: AIReportInput): string {
  const budgetMatch = input.salary.match(/(\d+)[-~](\d+)/);
  const budgetMid = budgetMatch ? (parseInt(budgetMatch[1]) + parseInt(budgetMatch[2])) / 2 : 0;
  const { salaryMedian, totalJobs, competitors } = input.marketData;
  
  const salaryComment = budgetMid < salaryMedian 
    ? `你的预算${input.salary}偏低，市场中位数${salaryMedian}K` 
    : budgetMid > salaryMedian + 5
    ? `你的预算${input.salary}有竞争力`
    : `你的预算${input.salary}与市场基本持平`;
  
  const supplyComment = totalJobs < 20 
    ? `类似岗位仅${totalJobs}个在招，供给紧张` 
    : `市场有${totalJobs}个类似岗位在招`;
  
  const compComment = competitors.length > 0 
    ? `竞品在招：${competitors.slice(0, 3).map(c => `${c.company}(${c.count}个)`).join('、')}`
    : '';
  
  const advice = budgetMid < salaryMedian
    ? `建议：薪资上调至${salaryMedian - 3}-${salaryMedian + 5}K，或放宽"${input.jd.niceToHaves[0] || '加分项'}"要求`
    : `建议：突出岗位差异化优势，加速招聘流程抢人`;

  return `根据你的选择，这个岗位需要[${input.strengths.slice(0, 3).join('+')}]的人才。市场扫描发现：${supplyComment}；${salaryComment}；${compComment ? compComment + '。' : ''}${advice}。`;
}
