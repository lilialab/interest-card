import type { DimensionKey, Pole, QuizQuestion } from "../../card-data/types";

export interface DimensionScore {
  key: DimensionKey;
  leftPole: Pole;
  rightPole: Pole;
  leftCount: number;
  rightCount: number;
  leftPercent: number;
  rightPercent: number;
  dominant: Pole;
}

export interface QuizResult {
  typeCode: string;
  dimensions: DimensionScore[];
}

const DIMENSION_ORDER: DimensionKey[] = ["EI", "SN", "TF", "JP"];
const DIMENSION_POLES: Record<DimensionKey, [Pole, Pole]> = {
  EI: ["E", "I"],
  SN: ["S", "N"],
  TF: ["T", "F"],
  JP: ["J", "P"],
};

export function computeQuizResult(
  questions: readonly QuizQuestion[],
  answers: readonly Pole[],
): QuizResult {
  const dimensions = DIMENSION_ORDER.map((key) => {
    const [leftPole, rightPole] = DIMENSION_POLES[key];
    let leftCount = 0;
    let rightCount = 0;
    let lastPole: Pole = leftPole;

    questions.forEach((question, index) => {
      if (question.dimension !== key) return;
      const pole = answers[index];
      if (!pole) return;
      if (pole === leftPole) leftCount += 1;
      else if (pole === rightPole) rightCount += 1;
      lastPole = pole;
    });

    const total = leftCount + rightCount;
    // 同票时取该维度最后一题的选择，保证结果确定且不偏向固定一极。
    const dominant =
      leftCount === rightCount
        ? lastPole
        : leftCount > rightCount
          ? leftPole
          : rightPole;
    const leftPercent = total > 0 ? Math.round((leftCount / total) * 100) : 50;
    const rightPercent = 100 - leftPercent;

    return {
      key,
      leftPole,
      rightPole,
      leftCount,
      rightCount,
      leftPercent,
      rightPercent,
      dominant,
    };
  });

  return {
    typeCode: dimensions.map((dimension) => dimension.dominant).join(""),
    dimensions,
  };
}
