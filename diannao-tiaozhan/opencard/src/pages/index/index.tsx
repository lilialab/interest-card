import { useEffect, useRef, useState } from "react";
import { Button, View, Text } from "@tarojs/components";
import { useCardTaro } from "@tarojs/taro";
import {
  resolveNavigateMiniProgramEnvType,
  type NavigateMiniProgramEnvType,
} from "@open-dy/vibecoding-sdk-opencard/interest-card/runtime/opencard";
import { questionBank, type QuestionItem, type QuestionGroupId } from "@/services/card-data";
import { useImmersiveSafeArea } from "../../hooks/useImmersiveSafeArea";
import "./index.css";

const TOTAL_QUESTIONS = 8;
const ADVANCE_DELAY_MS = 380;
const SHARE_COPY = "转发给那个总说自己懂电脑的朋友";
const TAP_SOUND_URL = "https://lf-aihub.douyinvod.com/obj/developer/card_7725763259349076777_ext/6ec605e385ca.wav";
const TAP_SOUND_VOLUME = 0.6;
const GROUP_PLAN: { group: QuestionGroupId; count: number }[] = [
  { group: "1-2", count: 4 },
  { group: "3-4", count: 3 },
  { group: "5", count: 1 },
];
const PROGRESS_CELLS = Array.from({ length: TOTAL_QUESTIONS }, (_, index) => index);
const OPTION_PREFIXES = ["[A]", "[B]"];
const OPTION_KEYS = ["A", "B"];

type QuizRank = {
  prefix: string;
  subtitle: string;
  comment: string;
  amber?: boolean;
};

type TapAudioHandle = {
  stop: () => void;
  play: () => void;
  destroy: () => void;
};

const QUIZ_RANKS: QuizRank[] = [
  { prefix: "黑铁", subtitle: "重启玄学家", comment: "遇事不决先重启，电脑和你都冷静一下。" },
  { prefix: "青铜", subtitle: "快捷键收藏家", comment: "快捷键背了一堆，关键时刻还是会找鼠标。" },
  { prefix: "白银", subtitle: "办公室求助热线", comment: "电脑一出问题，你比同事更想先找人问问。" },
  { prefix: "黄金", subtitle: "电脑城砍价选手", comment: "配置单能看懂一半，砍价先砍五百。" },
  { prefix: "铂金", subtitle: "全家首席运维", comment: "亲戚朋友的电脑问题，最后都会转接到你。" },
  { prefix: "钻石", subtitle: "人形任务管理器", comment: "哪个进程在偷吃内存，你一眼就能看出来。" },
  { prefix: "大师", subtitle: "工位最后防线", comment: "工位出现玄学故障，大家默认先喊你。" },
  { prefix: "宗师", subtitle: "机房传说", comment: "你路过的地方，网速都好像变快了一点。" },
  {
    prefix: "王者",
    subtitle: "零失误图灵",
    comment: "八题全中，建议直接接管全公司 IT 工位。",
    amber: true,
  },
];

function getRank(correctCount: number): QuizRank {
  const safeIndex = Math.max(0, Math.min(QUIZ_RANKS.length - 1, correctCount));
  return QUIZ_RANKS[safeIndex];
}

function shuffleQuestions(items: QuestionItem[]): QuestionItem[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

function pickQuizQuestions(): QuestionItem[] {
  const all = questionBank?.questions ?? [];
  const picked: QuestionItem[] = [];
  GROUP_PLAN.forEach(({ group, count }) => {
    const pool = shuffleQuestions(all.filter((item) => item.group === group));
    picked.push(...pool.slice(0, count));
  });
  return picked;
}

function buildLandingPath(
  questions: QuestionItem[],
  answers: (0 | 1)[],
  correctCount: number,
  rankId: number,
  updatedAt: number,
) {
  if (!updatedAt) return "pages/index/index";
  const params = [
    `q=${encodeURIComponent(questions.map((item) => item.id).join("."))}`,
    `a=${encodeURIComponent(answers.join("."))}`,
    `c=${correctCount}`,
    `r=${rankId}`,
    `t=${updatedAt}`,
  ];
  return `pages/index/index?${params.join("&")}`;
}

function progressCellClass(
  cellIndex: number,
  answeredCount: number,
  currentIndex: number,
  locked: boolean,
  resultPhase: boolean,
) {
  const classes = ["term-progress-cell"];
  const isFinale = cellIndex === TOTAL_QUESTIONS - 1;
  if (isFinale) classes.push("term-progress-cell-finale");
  if (cellIndex < answeredCount) {
    classes.push("term-progress-cell-done");
  } else if (
    !resultPhase &&
    cellIndex === currentIndex &&
    !(locked && cellIndex === TOTAL_QUESTIONS - 1)
  ) {
    classes.push("term-progress-cell-current");
  }
  return classes.join(" ");
}

export default function IndexPage() {
  const { top, bottom, left, right, ready } = useImmersiveSafeArea();
  const [envVersion, setEnvVersion] = useState<NavigateMiniProgramEnvType>();
  const [questions, setQuestions] = useState<QuestionItem[]>(() => pickQuizQuestions());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<0 | 1 | null>(null);
  const [answers, setAnswers] = useState<(0 | 1)[]>([]);
  const [locked, setLocked] = useState(false);
  const [resultPhase, setResultPhase] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(0);
  const lockedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const taroRef = useRef<openCardTaro | null>(null);
  const tapAudioRef = useRef<TapAudioHandle | null>(null);

  useCardTaro((taro) => {
    taroRef.current = taro;
    setEnvVersion(resolveNavigateMiniProgramEnvType(taro));
  });

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const audio = tapAudioRef.current;
      if (audio) {
        audio.destroy();
        tapAudioRef.current = null;
      }
    };
  }, []);

  const currentQuestion = questions[currentIndex];
  const questionNumber = resultPhase ? TOTAL_QUESTIONS : currentIndex + 1;
  const counterText = `${String(questionNumber).padStart(2, "0")} / ${String(TOTAL_QUESTIONS).padStart(2, "0")}`;
  const difficulty = currentQuestion ? currentQuestion.difficulty : 0;
  const stars = Array.from({ length: difficulty }, (_, index) => index);
  const isFinale = questionNumber === TOTAL_QUESTIONS;
  const answeredCount = answers.length;
  const correctCount = questions.reduce(
    (sum, item, index) => sum + (answers[index] === item.answer ? 1 : 0),
    0,
  );
  const rank = getRank(correctCount);
  const rankIndex = Math.max(0, Math.min(QUIZ_RANKS.length - 1, correctCount));
  const landingPath = buildLandingPath(questions, answers, correctCount, rankIndex, updatedAt);
  const contentTop = top + 12;
  const contentBottom = bottom + 8;
  const contentLeft = left + 24;
  const contentRight = Math.max(left + 24, right + 8);
  const resultClassName = rank.amber
    ? "term-result-stage term-result-stage-amber"
    : "term-result-stage";

  function playTapSound() {
    try {
      let audio = tapAudioRef.current;
      if (!audio) {
        const taro = taroRef.current;
        if (!taro) return;
        const created = taro.createInnerAudioContext();
        created.onError((error) => {
          console.error("createInnerAudioContext fail", { src: TAP_SOUND_URL, error });
        });
        created.src = TAP_SOUND_URL;
        created.obeyMuteSwitch = false;
        created.volume = TAP_SOUND_VOLUME;
        tapAudioRef.current = created;
        audio = created;
      }
      audio.stop();
      audio.play();
    } catch (error) {
      console.error("点击音效播放失败", error);
    }
  }

  function handleSelect(optionIndex: 0 | 1) {
    if (!ready || lockedRef.current || !currentQuestion || resultPhase) return;
    playTapSound();
    lockedRef.current = true;
    setLocked(true);
    setSelectedOption(optionIndex);
    setAnswers((prev) => [...prev, optionIndex]);
    setUpdatedAt(Date.now());
    const isLast = currentIndex >= questions.length - 1;
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      lockedRef.current = false;
      setLocked(false);
      setSelectedOption(null);
      if (isLast) {
        setResultPhase(true);
        return;
      }
      setCurrentIndex((prev) => prev + 1);
    }, ADVANCE_DELAY_MS);
  }

  function handleRestart() {
    playTapSound();
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    lockedRef.current = false;
    setLocked(false);
    setSelectedOption(null);
    setResultPhase(false);
    setCurrentIndex(0);
    setAnswers([]);
    setUpdatedAt(Date.now());
    setQuestions(pickQuizQuestions());
  }

  function optionClass(optionIndex: number) {
    const classes = ["term-option"];
    if (difficulty >= 5) classes.push("term-option-amber");
    if (selectedOption === optionIndex) {
      classes.push("term-option-selected");
    } else if (locked) {
      classes.push("term-option-dim");
    }
    return classes.join(" ");
  }

  return (
    <View className="widget-root widget-root-immersive">
      <View className="term-bg-glow" />
      <View className="term-bg-grid" />
      <View className="term-bg-scanlines" />
      <View className="term-bg-fade" />
      <View
        className="widget-content-immersive term-content"
        style={{
          paddingTop: `${contentTop}px`,
          paddingBottom: `${contentBottom}px`,
          paddingLeft: `${contentLeft}px`,
          paddingRight: `${contentRight}px`,
        }}
      >
        <View className={resultPhase ? "widget-header term-header term-header-result" : "widget-header term-header"}>
          <View className="term-header-row">
            <View className="term-brand">
              <Text className="term-brand-text">电脑段位测试</Text>
              <View className="term-brand-underline" />
            </View>
            <Text className="term-counter">{counterText}</Text>
          </View>
          <View className="term-progress">
            {PROGRESS_CELLS.map((cellIndex) => (
              <View
                key={`progress-${cellIndex}`}
                className={progressCellClass(
                  cellIndex,
                  answeredCount,
                  currentIndex,
                  locked,
                  resultPhase,
                )}
              />
            ))}
          </View>
        </View>
        <View className="widget-body term-body" __lynx_timing_flag="__lynx_timing_actual_fmp">
          {resultPhase ? (
            <View className={resultClassName}>
              <Text className="term-result-label">SYSTEM RANK</Text>
              <View className="term-result-rank">
                <Text className="term-result-prefix">{rank.prefix}</Text>
                <Text className="term-result-subtitle">{rank.subtitle}</Text>
              </View>
              <Text className="term-result-score">{`答对 ${correctCount} / ${TOTAL_QUESTIONS}`}</Text>
              <View className="term-result-divider" />
              <Text className="term-result-comment">{rank.comment}</Text>
              <Text className="term-result-share">{SHARE_COPY}</Text>
              <View className="term-result-actions">
                <View
                  className="term-restart-btn"
                  ariaLabel="再测一局"
                  onClick={handleRestart}
                >
                  <Text className="term-restart-text">再测一局</Text>
                </View>
                <Button
                  className="term-detail-btn"
                  hideBorder
                  openType="navigateToMiniProgram"
                  disabled={!envVersion}
                  data-app-id={APP_ID}
                  data-path={landingPath}
                  data-env-version={envVersion}
                >
                  <Text className="term-detail-text">查看答案与解析 ›</Text>
                </Button>
              </View>
            </View>
          ) : currentQuestion ? (
            <View key={currentQuestion.id} className="term-question-zone">
              <View className="term-question-block">
                <View className="term-question-meta">
                  <View className="term-stars">
                    {stars.map((starIndex) => (
                      <Text
                        key={`star-${starIndex}`}
                        className={difficulty >= 5 ? "term-star term-star-amber" : "term-star"}
                      >
                        ★
                      </Text>
                    ))}
                  </View>
                  {isFinale ? <Text className="term-finale-tag">压轴</Text> : null}
                </View>
                <Text className="term-question-text">{currentQuestion.question}</Text>
              </View>
              <View className="term-options">
                {currentQuestion.options.map((option, optionIndex) => (
                  <View
                    key={`${currentQuestion.id}-${optionIndex}`}
                    className={optionClass(optionIndex)}
                    ariaLabel={`选项${OPTION_KEYS[optionIndex]}：${option}`}
                    onClick={() => handleSelect(optionIndex === 0 ? 0 : 1)}
                  >
                    <Text className="term-option-prefix">{OPTION_PREFIXES[optionIndex]}</Text>
                    <Text className="term-option-text">{option}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <Text className="widget-state-message">题目加载异常，请稍后再试</Text>
          )}
        </View>
      </View>
    </View>
  );
}
