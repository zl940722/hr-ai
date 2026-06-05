import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

function getApiKey(): string {
  if (process.env.DASHSCOPE_API_KEY) return process.env.DASHSCOPE_API_KEY;
  const envPath = path.join(process.env.HOME || '', '.hermes', '.env');
  try {
    const content = fs.readFileSync(envPath, 'utf-8');
    const match = content.match(/DASHSCOPE_API_KEY=(.+)/);
    if (match) return match[1].trim();
  } catch {}
  return '';
}

interface QuestionInput {
  answers: { questionId: string; questionText: string; selectedText: string; tags: string[] }[];
  category: string;
  categoryLabel: string;
}

interface GeneratedQuestion {
  id: string;
  category: string;
  title: string;
  subtitle?: string;
  options: {
    id: string;
    emoji: string;
    text: string;
    tags: string[];
  }[];
}

export async function generateDynamicQuestions(input: QuestionInput): Promise<GeneratedQuestion[]> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return generateLocalFallback(input);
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
            content: `你是一位资深HR猎头顾问，擅长通过提问帮需求方梳理真实招聘需求。
你的核心能力是"矛盾探测"——发现需求方描述中不切实际或自相矛盾的地方，用选择题引导他们自己意识到问题。

输出格式：严格输出JSON数组，包含4个Question对象。不要输出任何其他内容。
每个Question结构：
{
  "id": "ai_q7" | "ai_q8" | "ai_q9" | "ai_q10",
  "category": "矛盾探测" | "现实校准" | "隐性需求" | "取舍决策",
  "title": "问题标题（一句话，直白有力）",
  "subtitle": "补充说明（可选，帮用户理解为什么要问这个）",
  "options": [
    { "id": "ai_qN_a", "emoji": "emoji字符", "text": "选项描述（20-30字）", "tags": ["标签1", "标签2"] },
    { "id": "ai_qN_b", "emoji": "emoji字符", "text": "选项描述", "tags": ["标签1", "标签2"] },
    { "id": "ai_qN_c", "emoji": "emoji字符", "text": "选项描述", "tags": ["标签1", "标签2"] }
  ]
}

出题原则：
1. q7（矛盾探测）：找到前面答案中两个相互矛盾或难以同时满足的点
2. q8（现实校准）：问"如果招不到怎么办"，逼出真正的底线
3. q9（隐性需求）：挖掘没有说出来但实际很在意的要求（如年龄、学历、公司背景）
4. q10（取舍决策）：给出一个二选一困境，逼出优先级`
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.8,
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
    if (!content) {
      console.warn('[QuestionGen] Empty response, falling back');
      return generateLocalFallback(input);
    }

    // Parse JSON from response (handle markdown code blocks)
    const jsonStr = content.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    const questions = JSON.parse(jsonStr) as GeneratedQuestion[];

    if (!Array.isArray(questions) || questions.length < 3) {
      console.warn('[QuestionGen] Invalid format, falling back');
      return generateLocalFallback(input);
    }

    // Ensure exactly 4 questions with correct IDs
    return questions.slice(0, 4).map((q, i) => ({
      ...q,
      id: `ai_q${7 + i}`,
      options: (q.options || []).slice(0, 4).map((o, j) => ({
        ...o,
        id: `ai_q${7 + i}_${String.fromCharCode(97 + j)}`,
      })),
    }));
  } catch (err: any) {
    console.error('[QuestionGen] Error:', err.message);
    return generateLocalFallback(input);
  }
}

function buildPrompt(input: QuestionInput): string {
  const answerSummary = input.answers
    .map(a => `- ${a.questionText}\n  → 选择：${a.selectedText}\n  → 标签：${a.tags.join('、')}`)
    .join('\n');

  return `需求方回答了以下6个问题来描述一个${input.categoryLabel}岗位：

${answerSummary}

请根据以上信息，生成4个深度追问：
1. 找到答案中最明显的矛盾或不切实际之处，出一道"矛盾探测题"
2. 出一道"现实校准题"——如果招不到完美人选，能接受什么底线
3. 出一道"隐性需求题"——挖出没说但可能很在意的隐性要求
4. 出一道"取舍决策题"——逼出一个二选一的困难选择

注意：题目要具体、接地气，不要用空泛的管理术语。要像一个懂行的猎头在跟用人部门聊天时问出的问题。`;
}

// Local fallback when API is unavailable
function generateLocalFallback(input: QuestionInput): GeneratedQuestion[] {
  return [
    {
      id: 'ai_q7',
      category: '矛盾探测',
      title: '你描述的理想候选人同时具备"开拓能力"和"管理经验"，现实中这两类人差异很大——如果只能优先一个？',
      subtitle: '很多需求方都想找"又能打又能管"的人，但这类人极少且极贵',
      options: [
        {
          id: 'ai_q7_a',
          emoji: '⚔️',
          text: '优先能打：先把业务跑起来，管理能力可以后补',
          tags: ['业务能力优先', '先战后管'],
        },
        {
          id: 'ai_q7_b',
          emoji: '👔',
          text: '优先能管：团队不能乱，业务可以慢慢摸索',
          tags: ['管理能力优先', '稳定性'],
        },
        {
          id: 'ai_q7_c',
          emoji: '💰',
          text: '两个都要，预算可以往上加',
          tags: ['不妥协', '高预算'],
        },
      ],
    },
    {
      id: 'ai_q8',
      category: '现实校准',
      title: '如果3个月内招不到完全匹配的人，你最愿意在哪个条件上让步？',
      subtitle: '招人是双向选择，有时候需要调整预期',
      options: [
        {
          id: 'ai_q8_a',
          emoji: '📅',
          text: '放宽经验要求：找个潜力股培养，但底子要好',
          tags: ['接受潜力型', '培养意愿'],
        },
        {
          id: 'ai_q8_b',
          emoji: '💰',
          text: '提高薪资预算：用溢价吸引更优秀的人',
          tags: ['愿意加薪', '人才溢价'],
        },
        {
          id: 'ai_q8_c',
          emoji: '🏗️',
          text: '拆分岗位：找两个人互补，而不是找一个全能选手',
          tags: ['岗位拆分', '团队互补'],
        },
        {
          id: 'ai_q8_d',
          emoji: '⏰',
          text: '延长招聘周期：宁可多等，也不降低标准',
          tags: ['不妥协', '宁缺毋滥'],
        },
      ],
    },
    {
      id: 'ai_q9',
      category: '隐性需求',
      title: '有没有一些"不会写在JD上但心里其实很在意"的要求？',
      subtitle: '诚实面对，这些隐性要求往往是真正的筛选标准',
      options: [
        {
          id: 'ai_q9_a',
          emoji: '🏢',
          text: '公司背景：最好来自头部企业或知名公司',
          tags: ['大厂背景', '品牌背书'],
        },
        {
          id: 'ai_q9_b',
          emoji: '🎓',
          text: '学历/专业：需要特定学历背景才放心',
          tags: ['学历门槛', '专业对口'],
        },
        {
          id: 'ai_q9_c',
          emoji: '🌍',
          text: '地域/语言：特定地区或语言能力是硬性要求',
          tags: ['地域限制', '语言能力'],
        },
        {
          id: 'ai_q9_d',
          emoji: '✅',
          text: '没有特别的隐性要求，能力到位就行',
          tags: ['开放心态', '能力导向'],
        },
      ],
    },
    {
      id: 'ai_q10',
      category: '取舍决策',
      title: '如果面前有两个候选人，你会选谁？',
      subtitle: '没有完美的人，这个选择暴露你真正的优先级',
      options: [
        {
          id: 'ai_q10_a',
          emoji: '🦁',
          text: 'A：经验丰富、来了就能干，但对你的行业没热情',
          tags: ['经验优先', '能力导向'],
        },
        {
          id: 'ai_q10_b',
          emoji: '🔥',
          text: 'B：经验差一些但极度渴望这个机会，冲劲十足',
          tags: ['热情优先', '潜力导向'],
        },
        {
          id: 'ai_q10_c',
          emoji: '🤷',
          text: '得面试了才知道，光看这些描述没法选',
          tags: ['面试驱动', '实际验证'],
        },
      ],
    },
  ];
}
