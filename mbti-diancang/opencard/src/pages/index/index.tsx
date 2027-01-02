import { useEffect, useState } from "react";
import { Button, View, Text } from "@tarojs/components";
import { useCardTaro } from "@tarojs/taro";
import {
  resolveNavigateMiniProgramEnvType,
  type NavigateMiniProgramEnvType,
} from "@open-dy/vibecoding-sdk-opencard/interest-card/runtime/opencard";
import type { Pole, QuizOption } from "../../../card-data/types";
import { QUESTIONS } from "../../../card-data/questions";
import { MBTI_TYPE_MAP } from "../../../card-data/mbti-types";
import { useImmersiveSafeArea } from "../../hooks/useImmersiveSafeArea";
import { computeQuizResult, type QuizResult } from "../../lib/quiz";
import "./index.css";

type Phase = "guide" | "question" | "result" | "error";

const LANDING_PAGE = "pages/index/index";

const AXES = [
  { key: "EI", left: "E", right: "I", label: "能量" },
  { key: "SN", left: "S", right: "N", label: "感知" },
  { key: "TF", left: "T", right: "F", label: "判断" },
  { key: "JP", left: "J", right: "P", label: "秩序" },
] as const;

const TYPE_AXIS_CLASSES = [
  "type-letter-ei",
  "type-letter-sn",
  "type-letter-tf",
  "type-letter-jp",
];

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

function buildLandingPath(result: QuizResult, updatedAt: number) {
  const readings = result.dimensions
    .map(
      (dimension) =>
        `${dimension.key.toLowerCase()}=${encodeURIComponent(String(dimension.leftPercent))}`,
    )
    .join("&");
  return `${LANDING_PAGE}?type=${encodeURIComponent(result.typeCode)}&${readings}&t=${updatedAt}`;
}

export default function IndexPage() {
  const { top, bottom, left } = useImmersiveSafeArea();
  const [isShort, setIsShort] = useState(false);
  const [envVersion, setEnvVersion] = useState<NavigateMiniProgramEnvType>("current");
  const [phase, setPhase] = useState<Phase>("guide");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Pole[]>([]);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [resultUpdatedAt, setResultUpdatedAt] = useState(0);
  const [certShown, setCertShown] = useState(false);
  const [openFailed, setOpenFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useCardTaro((taro) => {
    try {
      const resolved = resolveNavigateMiniProgramEnvType(taro);
      setEnvVersion(resolved || "current");
    } catch (error) {
      console.warn("[mbti] 环境版本读取失败，使用当前版本", error);
      setEnvVersion("current");
    }
    try {
      const info = taro.getSystemInfoSync();
      const height = info.windowHeight ?? info.screenHeight;
      if (typeof height === "number" && Number.isFinite(height) && height > 0) {
        setIsShort(height <= 700);
      }
    } catch (error) {
      console.warn("[mbti] 系统信息读取失败，使用默认布局", error);
    }
  });

  useEffect(() => {
    if (phase !== "result") return;
    const timer = setTimeout(() => {
      setCertShown(true);
    }, 20);
    return () => clearTimeout(timer);
  }, [phase]);

  const total = QUESTIONS.length;
  const hasQuestions = total > 0;
  const currentQuestion = phase === "question" ? QUESTIONS[currentIndex] : undefined;
  const profile = result ? MBTI_TYPE_MAP[result.typeCode] : undefined;
  const landingPath =
    result && resultUpdatedAt > 0
      ? buildLandingPath(result, resultUpdatedAt)
      : LANDING_PAGE;

  const horizontalPadding = Math.max(left, 24);
  const contentStyle = {
    paddingTop: `${top + 24}px`,
    paddingBottom: `${bottom}px`,
    paddingLeft: `${horizontalPadding}px`,
    paddingRight: `${horizontalPadding}px`,
  };

  const contentClassName = `widget-content-immersive${isShort ? " page-short" : ""}`;

  const resetProgress = () => {
    setCurrentIndex(0);
    setAnswers([]);
    setResult(null);
    setResultUpdatedAt(0);
    setCertShown(false);
    setOpenFailed(false);
    setErrorMessage("");
  };

  const startQuiz = () => {
    resetProgress();
    setPhase("question");
  };

  const retryLoad = () => {
    resetProgress();
    setPhase("guide");
  };

  const chooseOption = (option: QuizOption) => {
    if (!hasQuestions) return;
    const nextAnswers = [...answers, option.pole];
    setAnswers(nextAnswers);

    if (currentIndex + 1 >= total) {
      try {
        const computed = computeQuizResult(QUESTIONS, nextAnswers);
        if (!computed.typeCode || !MBTI_TYPE_MAP[computed.typeCode]) {
          throw new Error("结果档案未能归档");
        }
        setResult(computed);
        setResultUpdatedAt(Date.now());
        setCertShown(false);
        setOpenFailed(false);
        setPhase("result");
      } catch (error) {
        setErrorMessage(
          error instanceof Error && error.message
            ? error.message
            : "结果计算失败",
        );
        setPhase("error");
      }
      return;
    }

    setCurrentIndex(currentIndex + 1);
  };

  const progress = `${((currentIndex + 1) / total) * 100}%`;

  return (
    <View className="widget-root widget-root-immersive">
      <View className="archive-bg-top" />
      <View className="archive-bg-bottom" />
      <View className="archive-grid" />
      {phase === "result" && <View className="result-glow" />}
      <View className="archive-scrim" />
      <View className="archive-line archive-line-top" />
      <View className="archive-line archive-line-bottom" />

      <View className={contentClassName} style={contentStyle}>
        <View
          className="widget-body widget-adaptive"
          __lynx_timing_flag="__lynx_timing_actual_fmp"
        >
          {(!hasQuestions || phase === "error") && (
            <View className="screen error-screen">
              <Text className="status-message">档案暂时没有展开</Text>
              <Text className="status-reason">
                {!hasQuestions
                  ? "题库暂时未载入"
                  : errorMessage || "结果计算失败"}
              </Text>
              <View className="cta-primary error-retry" onClick={retryLoad}>
                <Text className="cta-primary-text">重新打开</Text>
              </View>
            </View>
          )}

          {hasQuestions && phase === "guide" && (
            <View className="screen">
              <View className="top-meta">
                <Text className="meta-eyebrow">MBTI 人格测试 典藏版</Text>
                <Text className="meta-no">NO. 01</Text>
              </View>

              <View className="guide-main">
                <View className="spectrometer">
                  {AXES.map((axis) => (
                    <View className="axis-row" key={axis.key}>
                      <View className="axis-track-row">
                        <Text className="axis-pole">{axis.left}</Text>
                        <View className="axis-track">
                          <View className="axis-line" />
                          <View className="axis-pointer" />
                        </View>
                        <Text className="axis-pole">{axis.right}</Text>
                      </View>
                      <Text className="axis-caption">{axis.label}</Text>
                    </View>
                  ))}
                </View>

                <View className="guide-title-block">
                  <Text className="guide-title">MBTI 人格测试</Text>
                  <Text className="guide-subtitle">
                    开源社区最新完整题库，耗时约 10 分钟
                  </Text>
                </View>
              </View>

              <View className="guide-footer">
                <View className="cta-primary" onClick={startQuiz}>
                  <Text className="cta-primary-text">开始测试</Text>
                </View>
              </View>
            </View>
          )}

          {hasQuestions && phase === "question" && currentQuestion && (
            <View className="screen">
              <View className="top-meta">
                <Text className="meta-eyebrow">MBTI 人格测试 典藏版</Text>
                <Text className="meta-counter">
                  {pad2(currentIndex + 1)} / {total}
                </Text>
              </View>

              <View className="progress-track">
                <View className="progress-fill" style={{ width: progress }} />
              </View>

              <View className="question-body" key={currentQuestion.id}>
                <View className="prompt-zone">
                  <Text className="question-prompt">{currentQuestion.prompt}</Text>
                </View>

                <View className="options-list">
                  {currentQuestion.options.map((option) => (
                    <View
                      key={option.id}
                      className="option-ticket"
                      onClick={() => chooseOption(option)}
                    >
                      <View className="option-badge">
                        <Text className="option-badge-text">{option.id}</Text>
                      </View>
                      <Text className="option-label">{option.label}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <View className="question-footer">
                <Text className="question-hint">凭第一直觉选择，没有对错</Text>
              </View>
            </View>
          )}

          {hasQuestions && phase === "result" && result && (
            <View className="screen">
              <View className="top-meta">
                <Text className="meta-eyebrow">MBTI 人格测试 典藏版 / 鉴定完成</Text>
                <Text className="meta-no">{`NO. ${total}`}</Text>
              </View>

              <View className="result-main">
                <View
                  className={`certificate${certShown ? " certificate-shown" : ""}`}
                >
                  <View className="cert-corner cert-corner-tl" />
                  <View className="cert-corner cert-corner-tr" />
                  <View className="cert-corner cert-corner-bl" />
                  <View className="cert-corner cert-corner-br" />

                  <View className="type-stamp">
                    {result.typeCode.split("").map((letter, index) => (
                      <Text
                        key={`${letter}-${index}`}
                        className={`type-letter ${TYPE_AXIS_CLASSES[index]}`}
                      >
                        {letter}
                      </Text>
                    ))}
                  </View>

                  <Text className="type-name">
                    {profile?.name ?? "典藏人格"}
                  </Text>
                  <Text className="type-tagline">
                    {profile?.tagline ?? "你的四维档案已封存。"}
                  </Text>
                  <Text className="type-catalog">
                    {`典藏编号 ${profile?.catalogNo ?? "NO. 16-00"}`}
                  </Text>

                  <View className="readings">
                    {result.dimensions.map((dimension) => {
                      const leftDominant =
                        dimension.dominant === dimension.leftPole;
                      const rightDominant =
                        dimension.dominant === dimension.rightPole;
                      const poleKey = dimension.key.toLowerCase();

                      return (
                        <View className="reading-row" key={dimension.key}>
                          <Text
                            className={`reading-pole${
                              leftDominant ? " reading-pole-dominant" : ""
                            }`}
                          >
                            {dimension.leftPole}
                          </Text>
                          <Text
                            className={`reading-percent${
                              leftDominant ? " reading-percent-dominant" : ""
                            }`}
                          >
                            {`${dimension.leftPercent}%`}
                          </Text>
                          <View className="reading-track">
                            <View
                              className={`reading-fill reading-fill-${poleKey}`}
                              style={{ width: `${dimension.leftPercent}%` }}
                            />
                          </View>
                          <Text
                            className={`reading-percent${
                              rightDominant ? " reading-percent-dominant" : ""
                            }`}
                          >
                            {`${dimension.rightPercent}%`}
                          </Text>
                          <Text
                            className={`reading-pole${
                              rightDominant ? " reading-pole-dominant" : ""
                            }`}
                          >
                            {dimension.rightPole}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>

        {hasQuestions && phase === "result" && result && (
          <View className="result-footer">
            <Button
              openType="navigateToMiniProgram"
              disabled={!envVersion}
              className={`result-cta${
                envVersion ? "" : " result-cta-disabled"
              }`}
              data-app-id={APP_ID}
              data-path={landingPath}
              data-env-version={envVersion}
              onError={() => setOpenFailed(true)}
            >
              {openFailed ? "打开失败，点击重试" : "打开完整图鉴"}
            </Button>
          </View>
        )}
      </View>
    </View>
  );
}
