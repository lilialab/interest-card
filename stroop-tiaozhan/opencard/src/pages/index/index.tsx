import { useEffect, useRef, useState } from "react";
import { Button, Text, View } from "@tarojs/components";
import { useCardTaro } from "@tarojs/taro";
import { useImmersiveSafeArea } from "../../hooks/useImmersiveSafeArea";
import "./index.css";

type Phase = "idle" | "playing" | "result";
type ColorKey = "red" | "blue" | "green" | "yellow";
type Feedback = "correct" | "wrong" | null;

interface Question {
  word: string;
  color: ColorKey;
}

type SfxAudio = {
  src: string;
  volume: number;
  obeyMuteSwitch: boolean;
  play: () => void;
  stop: () => void;
  destroy: () => void;
};

const COLORS: ColorKey[] = ["red", "blue", "green", "yellow"];
const WORDS = ["红", "蓝", "绿", "黄"];
const DURATION_MS = 20000;
const FEEDBACK_MS = 240;
const FLOAT_MS = 900;
const SFX_CORRECT_URL =
  "https://lf-aihub.douyinvod.com/obj/developer/card_7725336631323216682_ext/723500f06c6a.wav";
const SFX_WRONG_URL =
  "https://lf-aihub.douyinvod.com/obj/developer/card_7725336631323216682_ext/bb8610c138f1.wav";
const SFX_VOLUME = 1;
const SAMPLE_QUESTION: Question = { word: "红", color: "blue" };

function createQuestion(prev: Question | null): Question {
  const mismatch = Math.random() < 0.8;
  const colorIndex = Math.floor(Math.random() * COLORS.length);
  const wordIndex = mismatch
    ? (colorIndex + 1 + Math.floor(Math.random() * (COLORS.length - 1))) % COLORS.length
    : colorIndex;
  const next: Question = { word: WORDS[wordIndex], color: COLORS[colorIndex] };
  if (prev && prev.word === next.word && prev.color === next.color) {
    return createQuestion(prev);
  }
  return next;
}

function getScoreTitle(score: number): string {
  if (score >= 600) return "传说 · 干扰绝缘体";
  if (score >= 500) return "大师 · 干扰免疫体";
  if (score >= 300) return "高手 · 人形干扰过滤器";
  if (score >= 150) return "熟练 · 抗干扰练习生";
  if (score >= 50) return "进阶 · 干扰会晃神";
  return "入门 · 干扰一戳就破";
}

export default function IndexPage() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [question, setQuestion] = useState<Question>(SAMPLE_QUESTION);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [pickedColor, setPickedColor] = useState<ColorKey | null>(null);
  const [floatPoints, setFloatPoints] = useState(0);
  const [floatColor, setFloatColor] = useState<ColorKey | null>(null);
  const [floatTick, setFloatTick] = useState(0);
  const [shakeTick, setShakeTick] = useState(0);
  const [swapTick, setSwapTick] = useState(0);
  const [remainingMs, setRemainingMs] = useState(DURATION_MS);
  const deadlineRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const floatTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const correctAudioRef = useRef<SfxAudio | null>(null);
  const wrongAudioRef = useRef<SfxAudio | null>(null);
  const finishedRef = useRef(false);
  const { top, bottom, left, right, ready } = useImmersiveSafeArea();

  useCardTaro((taro) => {
    const correctAudio = taro.createInnerAudioContext() as unknown as SfxAudio;
    correctAudio.src = SFX_CORRECT_URL;
    correctAudio.volume = SFX_VOLUME;
    correctAudio.obeyMuteSwitch = false;
    const wrongAudio = taro.createInnerAudioContext() as unknown as SfxAudio;
    wrongAudio.src = SFX_WRONG_URL;
    wrongAudio.volume = SFX_VOLUME;
    wrongAudio.obeyMuteSwitch = false;
    correctAudioRef.current = correctAudio;
    wrongAudioRef.current = wrongAudio;
    return () => {
      if (correctAudioRef.current === correctAudio) {
        correctAudioRef.current = null;
      }
      if (wrongAudioRef.current === wrongAudio) {
        wrongAudioRef.current = null;
      }
      correctAudio.destroy();
      wrongAudio.destroy();
    };
  });

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (feedbackTimerRef.current !== null) {
        clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = null;
      }
      if (floatTimerRef.current !== null) {
        clearTimeout(floatTimerRef.current);
        floatTimerRef.current = null;
      }
    };
  }, []);

  const stopTimer = () => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const clearFeedback = () => {
    if (feedbackTimerRef.current !== null) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    setFeedback(null);
    setPickedColor(null);
  };

  const clearFloat = () => {
    if (floatTimerRef.current !== null) {
      clearTimeout(floatTimerRef.current);
      floatTimerRef.current = null;
    }
    setFloatColor(null);
  };

  const finishGame = () => {
    setRemainingMs(0);
    finishedRef.current = true;
    stopTimer();
    clearFeedback();
    clearFloat();
    setPhase("result");
  };

  const startGame = () => {
    if (!ready) return;
    stopTimer();
    clearFeedback();
    clearFloat();
    setScore(0);
    setCombo(0);
    setAnsweredCount(0);
    setCorrectCount(0);
    setRemainingMs(DURATION_MS);
    setQuestion(createQuestion(null));
    setSwapTick((value) => value + 1);
    deadlineRef.current = Date.now() + DURATION_MS;
    finishedRef.current = false;
    setPhase("playing");
    timerRef.current = setInterval(() => {
      const remain = deadlineRef.current - Date.now();
      if (remain <= 0) {
        finishGame();
        return;
      }
      setRemainingMs(remain);
    }, 100);
  };

  const showFeedback = (result: Feedback, picked: ColorKey) => {
    if (feedbackTimerRef.current !== null) {
      clearTimeout(feedbackTimerRef.current);
    }
    setFeedback(result);
    setPickedColor(picked);
    feedbackTimerRef.current = setTimeout(() => {
      feedbackTimerRef.current = null;
      setFeedback(null);
      setPickedColor(null);
    }, FEEDBACK_MS);
  };

  const playSfx = (audio: SfxAudio | null) => {
    if (!audio) return;
    audio.stop();
    audio.play();
  };

  const handleAnswer = (picked: ColorKey) => {
    if (phase !== "playing" || finishedRef.current) return;
    if (Date.now() >= deadlineRef.current) {
      finishGame();
      return;
    }
    if (picked === question.color) {
      const nextCombo = combo + 1;
      setScore((value) => value + nextCombo);
      setCombo(nextCombo);
      setAnsweredCount((value) => value + 1);
      setCorrectCount((value) => value + 1);
      showFeedback("correct", picked);
      playSfx(correctAudioRef.current);
      setFloatPoints(nextCombo);
      setFloatColor(picked);
      setFloatTick((value) => value + 1);
      if (floatTimerRef.current !== null) {
        clearTimeout(floatTimerRef.current);
      }
      floatTimerRef.current = setTimeout(() => {
        floatTimerRef.current = null;
        setFloatColor(null);
      }, FLOAT_MS);
      setQuestion(createQuestion(question));
      setSwapTick((value) => value + 1);
    } else {
      setCombo(0);
      setAnsweredCount((value) => value + 1);
      clearFloat();
      setShakeTick((value) => value + 1);
      showFeedback("wrong", picked);
      playSfx(wrongAudioRef.current);
    }
  };

  const swatchClass = (color: ColorKey) => {
    const base = `swatch swatch-${color}`;
    if (pickedColor !== color) return base;
    if (feedback === "correct") {
      return `${base} swatch-correct swatch-bounce-${swapTick % 2 === 0 ? "a" : "b"}`;
    }
    if (feedback === "wrong") return `${base} swatch-wrong`;
    return base;
  };

  const renderFloat = (color: ColorKey) =>
    floatColor === color ? (
      <View className="float-layer">
        <Text className={`float-points float-rise-${floatTick % 2 === 0 ? "a" : "b"}`}>
          +{floatPoints}
        </Text>
      </View>
    ) : null;

  const timeLeftSeconds = (Math.max(0, remainingMs) / 1000).toFixed(1);
  const timerPercent = Math.max(0, Math.min(100, (remainingMs / DURATION_MS) * 100));
  const timerWarn = remainingMs <= 5000;
  const accuracyText =
    answeredCount > 0 ? `${Math.round((correctCount / answeredCount) * 100)}%` : "--";

  const contentStyle = {
    paddingTop: `${top + 12}px`,
    paddingBottom: `${bottom}px`,
    paddingLeft: `${left + 20}px`,
    paddingRight: `${Math.max(20, right)}px`,
  };

  return (
    <View className="widget-root widget-root-immersive">
      <View className="widget-content-immersive" style={contentStyle}>
        <View
          className="widget-body widget-adaptive"
          __lynx_timing_flag="__lynx_timing_actual_fmp"
        >
          {phase === "idle" ? (
            <View className="card-screen idle-screen">
              <View className="idle-header">
                <View className="title-block">
                  <Text className="title-text">抗干扰挑战</Text>
                  <View className="color-bar">
                    <View className="color-bar-segment segment-red" />
                    <View className="color-bar-segment segment-blue" />
                    <View className="color-bar-segment segment-green" />
                    <View className="color-bar-segment segment-yellow" />
                  </View>
                </View>
                <View className="time-tag">
                  <Text className="time-tag-text">20 秒</Text>
                </View>
              </View>

              <View className="idle-stage">
                <Text className="sample-word">红</Text>
                <Text className="rule-main">测测你的抗干扰能力</Text>
                <Text className="rule-sub">选出你看到的颜色</Text>
              </View>

              <View className="idle-footer">
                <Button
                  className="primary-cta"
                  hideBorder
                  onClick={startGame}
                >
                  <Text className="primary-cta-text">开始挑战</Text>
                </Button>
              </View>
            </View>
          ) : phase === "result" ? (
            <View className="card-screen result-screen">
              <View className="result-header">
                <Text className="title-text">时间到</Text>
              </View>

              <View className="result-stage">
                <Text className="result-score">{score}</Text>
                <Text className="result-label">抗干扰指数</Text>
                <View className="result-title">
                  <Text className="result-title-text">{getScoreTitle(score)}</Text>
                </View>
                <Text className="result-accuracy">正确率 {accuracyText}</Text>
                <View className="color-bar result-color-bar">
                  <View className="color-bar-segment segment-red" />
                  <View className="color-bar-segment segment-blue" />
                  <View className="color-bar-segment segment-green" />
                  <View className="color-bar-segment segment-yellow" />
                </View>
              </View>

              <View className="idle-footer">
                <Button
                  className="primary-cta"
                  hideBorder
                  onClick={startGame}
                >
                  <Text className="primary-cta-text">再来一局</Text>
                </Button>
              </View>
            </View>
          ) : (
            <View className="card-screen play-screen">
              <View className="hud">
                <View className="hud-timer-block">
                  <View className="hud-timer-row">
                    <Text className={timerWarn ? "hud-timer hud-timer-warn" : "hud-timer"}>
                      {timeLeftSeconds}
                    </Text>
                    <Text className="hud-timer-unit">秒</Text>
                  </View>
                  <View className="timer-track">
                    <View className="timer-fill" style={{ width: `${timerPercent}%` }} />
                  </View>
                </View>
                <View className="hud-stats">
                  <View className="hud-stat">
                    <Text className="hud-stat-label">得分</Text>
                    <Text className="hud-stat-value">{score}</Text>
                  </View>
                </View>
              </View>

              <View
                className={`play-stage${
                  feedback === "wrong"
                    ? ` stage-shake-${shakeTick % 2 === 0 ? "a" : "b"}`
                    : ""
                }`}
              >
                <Text
                  className={`question-word word-${question.color} word-swap-${
                    swapTick % 2 === 0 ? "a" : "b"
                  }`}
                >
                  {question.word}
                </Text>
              </View>

              <View className="swatch-area">
                <View className="swatch-grid">
                  <View className="swatch-row">
                    <View className={swatchClass("red")} onClick={() => handleAnswer("red")}>
                      {renderFloat("red")}
                    </View>
                    <View className={swatchClass("blue")} onClick={() => handleAnswer("blue")}>
                      {renderFloat("blue")}
                    </View>
                  </View>
                  <View className="swatch-row">
                    <View className={swatchClass("green")} onClick={() => handleAnswer("green")}>
                      {renderFloat("green")}
                    </View>
                    <View className={swatchClass("yellow")} onClick={() => handleAnswer("yellow")}>
                      {renderFloat("yellow")}
                    </View>
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
