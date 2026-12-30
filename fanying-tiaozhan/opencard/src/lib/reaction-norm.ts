export interface ReactionEvaluation {
  ms: number;
  ageText: string;
  ageKey: number | null;
  tierLabel: string;
  tierComment: string;
}

/**
 * 年龄 → 典型简单视觉反应时（ms）的简化对照，取自常见公开研究结论的量级：
 * 20 岁出头处于低谷，之后随年龄缓慢上升，70 岁后明显变慢。
 */
export const REACTION_AGE_POINTS: Array<{ age: number; ms: number }> = [
  { age: 22, ms: 245 },
  { age: 30, ms: 255 },
  { age: 40, ms: 270 },
  { age: 50, ms: 290 },
  { age: 60, ms: 320 },
  { age: 70, ms: 355 },
  { age: 80, ms: 400 },
];

export function estimateReactionAge(ms: number): { ageText: string; ageKey: number | null } {
  if (ms <= 0) {
    return { ageText: "年龄无法测量", ageKey: REACTION_AGE_POINTS[0].age };
  }
  if (ms <= REACTION_AGE_POINTS[0].ms) {
    return { ageText: "22 岁 · 反应力巅峰期", ageKey: REACTION_AGE_POINTS[0].age };
  }
  const last = REACTION_AGE_POINTS[REACTION_AGE_POINTS.length - 1];
  if (ms >= last.ms) {
    return { ageText: "约相当于 80 岁以上", ageKey: last.age };
  }
  for (let i = 1; i < REACTION_AGE_POINTS.length; i += 1) {
    const prev = REACTION_AGE_POINTS[i - 1];
    const next = REACTION_AGE_POINTS[i];
    if (ms <= next.ms) {
      const ratio = (ms - prev.ms) / (next.ms - prev.ms);
      const age = Math.round(prev.age + ratio * (next.age - prev.age));
      return { ageText: `约相当于 ${age} 岁`, ageKey: age };
    }
  }
  return { ageText: "约相当于 80 岁以上", ageKey: last.age };
}

export function getReactionTier(ms: number): { tierLabel: string; tierComment: string } {
  if (ms <= 0) {
    return { tierLabel: "系统崩溃级", tierComment: "太快了，系统无法处理" };
  }
  if (ms < 200) {
    return { tierLabel: "外挂级", tierComment: "手比脑子还快，建议自首" };
  }
  if (ms < 240) {
    return { tierLabel: "猎豹附体", tierComment: "别人还没看清，你已经点完了" };
  }
  if (ms < 290) {
    return { tierLabel: "纯人类", tierComment: "标准出厂配置，不功不过" };
  }
  if (ms < 340) {
    return { tierLabel: "慢半拍", tierComment: "绿灯都替你着急了" };
  }
  if (ms < 400) {
    return { tierLabel: "树懒预备役", tierComment: "大脑在加载，手指还没收到通知" };
  }
  return { tierLabel: "闪电的反义词", tierComment: "反射弧绕地球一圈才到手指" };
}

export function evaluateReaction(ms: number): ReactionEvaluation {
  const { ageText, ageKey } = estimateReactionAge(ms);
  const { tierLabel, tierComment } = getReactionTier(ms);
  return { ms, ageText, ageKey, tierLabel, tierComment };
}
