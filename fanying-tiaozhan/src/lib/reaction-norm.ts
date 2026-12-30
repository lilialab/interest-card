export interface ReactionEvaluation {
  ms: number;
  ageText: string;
  ageKey: number;
  tierLabel: string;
  tierComment: string;
}

export interface ReactionAgeRow {
  age: number;
  ms: number;
  barWidth: number;
}

/**
 * 与卡面保持同一套简化对照：取自常见简单视觉反应时研究的量级。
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

const MIN_BAR_WIDTH = 58;
const MAX_BAR_WIDTH = 100;

export const REACTION_AGE_ROWS: ReactionAgeRow[] = REACTION_AGE_POINTS.map((point, index) => {
  const first = REACTION_AGE_POINTS[0].ms;
  const last = REACTION_AGE_POINTS[REACTION_AGE_POINTS.length - 1].ms;
  const ratio = index === 0 ? 0 : (point.ms - first) / (last - first);
  return {
    age: point.age,
    ms: point.ms,
    barWidth: Math.round(MIN_BAR_WIDTH + ratio * (MAX_BAR_WIDTH - MIN_BAR_WIDTH)),
  };
});

function estimateAge(ms: number): { ageText: string; ageKey: number } {
  const first = REACTION_AGE_POINTS[0];
  if (ms <= 0) {
    return { ageText: "年龄无法测量", ageKey: first.age };
  }
  if (ms <= first.ms) {
    return { ageText: "22 岁 · 反应力巅峰期", ageKey: first.age };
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

function getTier(ms: number): { tierLabel: string; tierComment: string } {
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
  const { ageText, ageKey } = estimateAge(ms);
  const { tierLabel, tierComment } = getTier(ms);
  return { ms, ageText, ageKey, tierLabel, tierComment };
}

export function parseReactionMs(raw: unknown): number | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = typeof value === "number" ? value : Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < -1000 || parsed > 3000) {
    return null;
  }
  return parsed;
}

export function findNearestAgeRow(ageKey: number): ReactionAgeRow {
  let nearest = REACTION_AGE_ROWS[0];
  let bestDiff = Math.abs(ageKey - nearest.age);
  REACTION_AGE_ROWS.forEach((row) => {
    const diff = Math.abs(ageKey - row.age);
    if (diff < bestDiff) {
      nearest = row;
      bestDiff = diff;
    }
  });
  return nearest;
}
