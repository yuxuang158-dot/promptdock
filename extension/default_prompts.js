window.DEFAULT_PROMPTS = [
  {
    id: "starter-1",
    title: "深度总结网页/长文",
    category: "效率",
    content: "请用结构化中文总结以下内容，输出：\n1. 一句话核心结论\n2. 3-5 个关键要点（带数据或事实）\n3. 可直接落地的行动建议\n\n原文：\n{{正文}}"
  },
  {
    id: "starter-2",
    title: "代码审查与重构",
    category: "编程",
    content: "你是一位资深{{语言}}工程师。请审查以下代码，指出潜在 Bug、边界情况和性能问题，并给出更简洁、可维护的重构版本及修改说明：\n\n```\n{{代码}}\n```"
  },
  {
    id: "starter-3",
    title: "小红书爆款图文改写",
    category: "自媒体",
    content: "请把下面的素材改写成一篇小红书干货笔记。\n要求：\n- 提供 3 个高点击率标题（含情绪或数字钩子）\n- 正文分点清晰、口语化、有真实感、避免 AI 腔\n- 结尾加互动提问和 5 个精准标签\n\n素材：\n{{素材}}"
  },
  {
    id: "starter-4",
    title: "中英地道互译（去机翻味）",
    category: "语言",
    content: "请将以下内容翻译为地道自然的{{目标语言}}，保持原意但符合母语者表达习惯，适用于{{使用场景}}场景，不要逐字直译：\n\n{{文本}}"
  },
  {
    id: "starter-5",
    title: "Academic Paper Polish (EN)",
    category: "Academic",
    content: "Act as a native English academic editor in {{field}}. Polish the following paragraph for clarity, conciseness, and formal academic tone while preserving the technical meaning. List key edits briefly after the revised version:\n\n{{paragraph}}"
  },
  {
    id: "starter-6",
    title: "First-Principles Concept Explainer",
    category: "Learning",
    content: "Explain {{concept}} from first principles. Start with an intuitive 2-sentence analogy, then break down the core mechanism step by step, and end with 2 common misconceptions."
  }
];
