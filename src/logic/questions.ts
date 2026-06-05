import { Question } from '../types';

// =============================================
// 固定核心题 (q1-q3)：所有岗位通用
// =============================================
export const coreQuestions: Question[] = [
  {
    id: 'q1_mission',
    category: '岗位定位',
    title: '这个岗位最核心的使命是什么？',
    subtitle: '想象这个人到岗半年后，你最希望听到别人怎么评价TA的工作',
    options: [
      {
        id: 'q1_a',
        emoji: '🚀',
        text: '把一块新业务从0到1跑起来，快速验证模式',
        tags: ['开拓型', '创业心态', '0-1经验'],
      },
      {
        id: 'q1_b',
        emoji: '📈',
        text: '在现有基础上把业绩做上去，带团队拿结果',
        tags: ['增长导向', '业绩驱动', '目标管理'],
      },
      {
        id: 'q1_c',
        emoji: '🔧',
        text: '搭建体系、优化流程，让团队运转更高效',
        tags: ['体系建设', '流程优化', '管理成熟度'],
      },
      {
        id: 'q1_d',
        emoji: '🤝',
        text: '维护关键客户关系，守住并扩大市场份额',
        tags: ['客户管理', '关系维护', '商务拓展'],
      },
    ],
  },
  {
    id: 'q2_rhythm',
    category: '工作环境',
    title: '这个岗位日常的工作节奏更接近哪种？',
    options: [
      {
        id: 'q2_a',
        emoji: '🏃',
        text: '快节奏、多任务并行，每天都在救火和推进',
        tags: ['抗压能力', '多任务处理', '执行力'],
      },
      {
        id: 'q2_b',
        emoji: '🎯',
        text: '有明确的阶段性目标，按节奏稳步推进',
        tags: ['计划性', '目标导向', '节奏感'],
      },
      {
        id: 'q2_c',
        emoji: '🧠',
        text: '需要深度思考，产出高质量的方案和决策',
        tags: ['深度思考', '方案能力', '战略视角'],
      },
      {
        id: 'q2_d',
        emoji: '🌊',
        text: '随业务波动灵活调整，有时冲刺有时沉淀',
        tags: ['适应力', '灵活性', '业务敏感度'],
      },
    ],
  },
  {
    id: 'q3_team',
    category: '团队状态',
    title: '目前团队的状态是怎样的？',
    options: [
      {
        id: 'q3_a',
        emoji: '👤',
        text: '暂时没团队，需要TA先自己干出成绩再组建',
        tags: ['独立作战', '从0搭建', '先业务后管理'],
      },
      {
        id: 'q3_b',
        emoji: '👥',
        text: '有小团队，但需要TA带起来、建立规范',
        tags: ['团队搭建', '带教能力', '规范化'],
      },
      {
        id: 'q3_c',
        emoji: '🏢',
        text: '团队成熟运转，需要一个能镇住场、指明方向的人',
        tags: ['领导力', '战略指引', '成熟团队管理'],
      },
      {
        id: 'q3_d',
        emoji: '🔄',
        text: '团队经历了一些变动，需要稳定军心、重建信心',
        tags: ['变革管理', '团队凝聚力', '情商'],
      },
    ],
  },
];

// =============================================
// 分类题库：根据前3题推断的岗位方向分流
// =============================================

export type JobCategory = 'startup' | 'growth' | 'management' | 'sales';

export const CATEGORY_LABELS: Record<JobCategory, string> = {
  startup: '创业开拓型',
  growth: '业绩增长型',
  management: '管理建设型',
  sales: '商务拓展型',
};

const categoryPools: Record<JobCategory, Question[]> = {
  // 创业开拓型：0-1新业务
  startup: [
    {
      id: 'cat_risk',
      category: '风险偏好',
      title: '这个岗位对"失败"的容忍度有多高？',
      subtitle: '创业阶段难免试错，关键是能错多少次',
      options: [
        {
          id: 'cat_risk_a',
          emoji: '🔥',
          text: '允许快速试错，但要能从失败中快速复盘迭代',
          tags: ['试错能力', '快速迭代', '复盘力'],
        },
        {
          id: 'cat_risk_b',
          emoji: '🎯',
          text: '可以犯错但不能犯大错，关键战役必须打赢',
          tags: ['风险判断', '关键决策', '战略定力'],
        },
        {
          id: 'cat_risk_c',
          emoji: '📋',
          text: '需要稳扎稳打，每步都要有数据和逻辑支撑',
          tags: ['数据驱动', '严谨性', '可验证'],
        },
      ],
    },
    {
      id: 'cat_solo',
      category: '作战模式',
      title: '前期TA更像哪种角色？',
      options: [
        {
          id: 'cat_solo_a',
          emoji: '🦸',
          text: '全能战士：什么都能干，先一个人把业务跑通',
          tags: ['全能型', '自驱力', '多面手'],
        },
        {
          id: 'cat_solo_b',
          emoji: '🎬',
          text: '导演型：自己不一定要会做，但要能组局、找对人',
          tags: ['资源整合', '组局能力', '识人用人'],
        },
        {
          id: 'cat_solo_c',
          emoji: '🔬',
          text: '专家型：在某个关键领域有深度，靠专业突破带动业务',
          tags: ['专业深度', '技术壁垒', '单点突破'],
        },
      ],
    },
    {
      id: 'cat_speed',
      category: '节奏预期',
      title: '你希望多快看到阶段性成果？',
      options: [
        {
          id: 'cat_speed_a',
          emoji: '⚡',
          text: '1个月内必须有可展示的成果或验证结果',
          tags: ['极速交付', '短期验证', '紧迫感'],
        },
        {
          id: 'cat_speed_b',
          emoji: '📅',
          text: '给3个月时间搭基础，6个月内看到方向',
          tags: ['中期规划', '基础建设', '耐心'],
        },
        {
          id: 'cat_speed_c',
          emoji: '🌱',
          text: '这是一个长线投入，前半年允许探索和沉淀',
          tags: ['长线思维', '战略耐心', '深度探索'],
        },
      ],
    },
  ],

  // 业绩增长型：做增长
  growth: [
    {
      id: 'cat_target',
      category: '目标预期',
      title: '这个岗位的业绩增长预期是怎样的？',
      options: [
        {
          id: 'cat_target_a',
          emoji: '🚀',
          text: '翻倍级增长：需要找到突破性打法，不满足线性增长',
          tags: ['突破性增长', '创新打法', '高目标'],
        },
        {
          id: 'cat_target_b',
          emoji: '📈',
          text: '稳健增长30-50%：在现有基础上优化提升',
          tags: ['稳健增长', '优化能力', '精细化运营'],
        },
        {
          id: 'cat_target_c',
          emoji: '🎯',
          text: '守住基本盘的同时找到新增长点',
          tags: ['攻守兼备', '基本盘', '新增长探索'],
        },
      ],
    },
    {
      id: 'cat_method',
      category: '增长方式',
      title: '你更希望TA用什么方式驱动增长？',
      options: [
        {
          id: 'cat_method_a',
          emoji: '🧪',
          text: '数据驱动：A/B测试、漏斗优化，用数据找到增长杠杆',
          tags: ['数据分析', '实验驱动', '增长黑客'],
        },
        {
          id: 'cat_method_b',
          emoji: '💡',
          text: '创意驱动：打造爆款内容/活动，靠创意破圈',
          tags: ['创意能力', '内容营销', '破圈思维'],
        },
        {
          id: 'cat_method_c',
          emoji: '🤝',
          text: '渠道驱动：拓展合作渠道，借力打力做规模',
          tags: ['渠道拓展', 'BD能力', '规模化'],
        },
        {
          id: 'cat_method_d',
          emoji: '🔧',
          text: '体系驱动：搭建可复制的增长体系和SOP',
          tags: ['体系搭建', 'SOP', '可复制'],
        },
      ],
    },
    {
      id: 'cat_territory',
      category: '职责范围',
      title: '这个岗位的职责边界更偏向？',
      options: [
        {
          id: 'cat_territory_a',
          emoji: '🎯',
          text: '专注一个核心指标，深扎做透',
          tags: ['专注', '深耕', '单一指标'],
        },
        {
          id: 'cat_territory_b',
          emoji: '🌐',
          text: '覆盖多个增长环节，全链路把控',
          tags: ['全链路', '综合能力', '全局观'],
        },
        {
          id: 'cat_territory_c',
          emoji: '🔄',
          text: '根据业务需要灵活调整重心',
          tags: ['灵活性', '应变力', '优先级管理'],
        },
      ],
    },
  ],

  // 管理建设型：搭体系
  management: [
    {
      id: 'cat_scope',
      category: '管理幅度',
      title: '这个岗位直接管理的团队规模大概是？',
      options: [
        {
          id: 'cat_scope_a',
          emoji: '👥',
          text: '5人以下小团队，手把手带',
          tags: ['小团队管理', '深度带教', '亲力亲为'],
        },
        {
          id: 'cat_scope_b',
          emoji: '🏢',
          text: '5-20人中等团队，需要建中层',
          tags: ['中层建设', '分层管理', '授权能力'],
        },
        {
          id: 'cat_scope_c',
          emoji: '🏗️',
          text: '20人以上大团队，需要搭管理架构',
          tags: ['组织架构', '管理体系', '间接管理'],
        },
      ],
    },
    {
      id: 'cat_style',
      category: '管理风格',
      title: '这个岗位更需要什么管理风格？',
      options: [
        {
          id: 'cat_style_a',
          emoji: '🎖️',
          text: '强势推动型：高标准严要求，用结果说话',
          tags: ['强执行力', '高标准', '结果导向'],
        },
        {
          id: 'cat_style_b',
          emoji: '🌱',
          text: '教练赋能型：激发团队潜力，帮人成长',
          tags: ['教练式', '人才培养', '赋能'],
        },
        {
          id: 'cat_style_c',
          emoji: '🤝',
          text: '协作共识型：凝聚共识，让大家心往一处使',
          tags: ['共识建设', '凝聚力', '协作'],
        },
        {
          id: 'cat_style_d',
          emoji: '🧭',
          text: '战略引领型：指明方向，让团队知道往哪打',
          tags: ['战略思维', '方向感', '愿景驱动'],
        },
      ],
    },
    {
      id: 'cat_cross',
      category: '跨部门协作',
      title: '这个岗位跨部门协调的需求有多大？',
      options: [
        {
          id: 'cat_cross_a',
          emoji: '🔗',
          text: '非常高：需要频繁推动多个部门协同完成目标',
          tags: ['跨部门协调', '政治智慧', '推动力'],
        },
        {
          id: 'cat_cross_b',
          emoji: '⚖️',
          text: '中等：偶尔需要跨部门协作，主要精力在自己地盘',
          tags: ['适度协作', '边界清晰', '聚焦'],
        },
        {
          id: 'cat_cross_c',
          emoji: '🏠',
          text: '较低：基本在自己团队内闭环，不太需要外部依赖',
          tags: ['闭环能力', '自给自足', '独立运作'],
        },
      ],
    },
  ],

  // 商务拓展型：搞客户
  sales: [
    {
      id: 'cat_deal',
      category: '业务模式',
      title: '这个岗位的业务模式更接近？',
      options: [
        {
          id: 'cat_deal_a',
          emoji: '🎯',
          text: '大客户深耕：少数高价值客户，长周期深度经营',
          tags: ['大客户', '长周期', '深度经营'],
        },
        {
          id: 'cat_deal_b',
          emoji: '🌊',
          text: '规模化获客：标准化产品，追求量和效率',
          tags: ['规模化', '标准化', '高效率'],
        },
        {
          id: 'cat_deal_c',
          emoji: '🤝',
          text: '渠道/合作伙伴模式：借力打力，管理渠道网络',
          tags: ['渠道管理', '合作伙伴', '网络效应'],
        },
      ],
    },
    {
      id: 'cat_hunt',
      category: '猎农平衡',
      title: '这个岗位更需要"猎人"还是"农夫"？',
      options: [
        {
          id: 'cat_hunt_a',
          emoji: '🏹',
          text: '猎人型：主攻新客户开拓，签完就交给别人',
          tags: ['新客户开拓', '破冰能力', '进攻性'],
        },
        {
          id: 'cat_hunt_b',
          emoji: '🌾',
          text: '农夫型：深耕现有客户，做深做透、扩大续约',
          tags: ['客户经营', '续约扩展', '长期关系'],
        },
        {
          id: 'cat_hunt_c',
          emoji: '⚔️',
          text: '混合型：自己开拓+自己维护，全生命周期负责',
          tags: ['全生命周期', '端到端', '综合能力'],
        },
      ],
    },
    {
      id: 'cat_cycle',
      category: '销售周期',
      title: '典型的销售周期大概多长？',
      options: [
        {
          id: 'cat_cycle_a',
          emoji: '⚡',
          text: '短周期（1-4周）：快速决策，量是核心',
          tags: ['快速成交', '高频', '效率优先'],
        },
        {
          id: 'cat_cycle_b',
          emoji: '📅',
          text: '中周期（1-3个月）：需要多轮沟通和方案定制',
          tags: ['方案销售', '需求挖掘', '定制能力'],
        },
        {
          id: 'cat_cycle_c',
          emoji: '🏗️',
          text: '长周期（3个月+）：复杂决策链，需要战略耐心',
          tags: ['战略销售', '多层决策', '长线经营'],
        },
      ],
    },
  ],
};

// =============================================
// 路由逻辑：根据前3题答案推断岗位方向
// =============================================
export function detectCategory(answers: Record<string, string>): JobCategory {
  const q1 = answers['q1_mission'];
  const q3 = answers['q3_team'];

  // q1 is the strongest signal
  if (q1 === 'q1_a') {
    // 0-1开拓 → startup，但如果团队已成熟则偏management
    return q3 === 'q3_c' ? 'management' : 'startup';
  }
  if (q1 === 'q1_b') {
    // 增长导向 → growth，但如果没团队且是客户导向则sales
    return q3 === 'q3_a' ? 'growth' : 'growth';
  }
  if (q1 === 'q1_c') {
    // 体系建设 → management
    return 'management';
  }
  if (q1 === 'q1_d') {
    // 客户关系 → sales
    return 'sales';
  }

  // Default: management
  return 'management';
}

// 获取分类题目（3题）
export function getCategoryQuestions(category: JobCategory): Question[] {
  return categoryPools[category] || categoryPools.management;
}

// =============================================
// 兼容旧代码：导出合并后的完整题目列表（用于resultEngine等）
// 注意：动态AI题目(q7-q10)不在此处，它们在运行时追加
// =============================================
export const questions: Question[] = [
  ...coreQuestions,
  // 默认用management的题目作为fallback（resultEngine需要静态引用）
  ...categoryPools.management,
];

// 所有分类题库的合并（用于resultEngine的options查找）
export const allStaticQuestions: Question[] = [
  ...coreQuestions,
  ...Object.values(categoryPools).flat(),
];
