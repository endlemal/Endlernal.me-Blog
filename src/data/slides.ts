export interface SlideDeck {
  slug: string
  title: string
  subtitle: string
  date: string
  pages: number
  duration: string
  format: string
  tags: string[]
  cover: string
  coverAlt: string
  href: string
  overviewHref: string
  presenterHref: string
}

export const slideDecks: SlideDeck[] = [
  {
    slug: '2026-q4-ai-hot-topics',
    title: '狂飙、门禁与破壁：2026 Q4 AI 圈六大顶流热点',
    subtitle: '复盘 2026 年 10–12 月 AI 圈六大事件：密码学大地震、Anthropic $1.5T IPO 与双轨门禁、GPT-6.3 × Gemini 4 闪电战、中国开源权重围剿、xQc 数字血汗工厂与 Genie 4 世界模型。',
    date: '2026-12-18',
    pages: 19,
    duration: '约 15 分钟',
    format: '6 段背景视频 · 磨砂浮层',
    tags: [
      '2026 Q4',
      '密码学',
      'Anthropic IPO',
      '开源权重',
      'xQc',
      'Genie 4',
    ],
    cover: '/slides/2026-q4-ai-hot-topics/img/q4-cover.jpg',
    coverAlt: '2026 Q4 AI 圈六大热点暗黑棱镜封面',
    href: '/slides/2026-q4-ai-hot-topics/',
    overviewHref: '/slides/2026-q4-ai-hot-topics/#/overview/',
    presenterHref: '/slides/2026-q4-ai-hot-topics/#/presenter/',
  },
  {
    slug: 'zhaochenyang-rsi-dialogue',
    title: '在 RSI 前夜：AI Coding、评估与信任｜对话赵晨阳',
    subtitle: '整理自 NICE Talk、《有限理性》与《十字路口》三场深度对谈：从 SGLang 前缀树、AI Coding 拯救核心代码库与 xQc 破圈对照，聊到 Evaluation 瓶颈、BDFL 明史三律与「悲欣交集」。',
    date: '2026-12-18',
    pages: 34,
    duration: '约 25 分钟',
    format: '2 段直播实录 · 三场播客整理',
    tags: [
      'SGLang',
      'AI Coding',
      'Evaluation',
      'BDFL',
      'RSI',
      'xQc',
    ],
    cover: '/slides/zhaochenyang-rsi-dialogue/zcy/sglang-arch.svg',
    coverAlt: 'SGLang 前缀树与推理引擎架构示意图',
    href: '/slides/zhaochenyang-rsi-dialogue/',
    overviewHref: '/slides/zhaochenyang-rsi-dialogue/#/overview/',
    presenterHref: '/slides/zhaochenyang-rsi-dialogue/#/presenter/',
  },
]
