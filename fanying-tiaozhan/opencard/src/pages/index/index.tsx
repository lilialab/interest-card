import { useCallback, useEffect, useRef, useState } from "react";
import { View, Text } from "@tarojs/components";
import { useCardTaro, useDidHide } from "@tarojs/taro";
import { navigateToMiniProgram } from "@open-dy/vibecoding-sdk-opencard/interest-card/runtime/opencard";
import { evaluateReaction, type ReactionEvaluation } from "@/lib/reaction-norm";
import "./index.css";

type ReactionPhase = "idle" | "waiting" | "go" | "early" | "result";

const PAD_ARIA_LABELS: Record<ReactionPhase, string> = {
  idle: "开始反应速度测试",
  waiting: "等待变绿，变绿后点击",
  go: "已变绿，立刻点击记录反应时间",
  early: "抢跑了，还没变绿就点了",
  result: "反应速度测试结果",
};

// 个人页作品只能用 onClick，会额外算上抬手与 tap 识别耗时
const CLICK_LATENCY_OFFSET_MS = 80;

export default function IndexPage() {
  const taroRef = useRef<openCardTaro>();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const goAtRef = useRef(0);
  const [phase, setPhase] = useState<ReactionPhase>("idle");
  const [resultMs, setResultMs] = useState<number | null>(null);
  const [evaluation, setEvaluation] = useState<ReactionEvaluation | null>(null);

  useCardTaro((taro) => {
    taroRef.current = taro;
  });

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  useDidHide(() => {
    clearTimer();
    setPhase((current) => (current === "waiting" || current === "go" ? "idle" : current));
  });

  const startRound = useCallback(() => {
    clearTimer();
    setPhase("waiting");
    const delay = 1000 + Math.floor(Math.random() * 2000);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      goAtRef.current = Date.now();
      setPhase("go");
      // 等到下一帧再取起点，尽量贴近绿色真正上屏的时刻
      const raf = (
        globalThis as {
          requestAnimationFrame?: (callback: () => void) => number;
        }
      ).requestAnimationFrame;
      if (typeof raf === "function") {
        raf(() => {
          goAtRef.current = Date.now();
        });
      }
    }, delay);
  }, [clearTimer]);

  const handlePadClick = useCallback(() => {
    if (phase === "idle") {
      startRound();
      return;
    }
    if (phase === "waiting") {
      clearTimer();
      setPhase("early");
      return;
    }
    if (phase === "go") {
      const ms = Date.now() - goAtRef.current - CLICK_LATENCY_OFFSET_MS;
      setResultMs(ms);
      setEvaluation(evaluateReaction(ms));
      setPhase("result");
    }
  }, [phase, clearTimer, startRound]);

  const isPadClickable = phase === "idle" || phase === "waiting" || phase === "go";

  const handleOpenLanding = useCallback(() => {
    const taro = taroRef.current;
    if (!taro) {
      return;
    }
    const query = resultMs === null ? "" : `?ms=${encodeURIComponent(String(resultMs))}`;
    try {
      void navigateToMiniProgram(taro, {
        path: `pages/index/index${query}`,
      }).catch((error) => {
        console.error("[opencard] navigate to landing failed", error);
      });
    } catch (error) {
      console.error("[opencard] navigate to landing failed", error);
    }
  }, [resultMs]);

  const padClass = `reaction-pad reaction-pad-${phase}`;

  return (
    <View className="widget-root">
      <View
        className="widget-body reaction-body"
        __lynx_timing_flag="__lynx_timing_actual_fmp"
      >
        <View
          className={padClass}
          onClick={isPadClickable ? handlePadClick : undefined}
          ariaLabel={PAD_ARIA_LABELS[phase]}
        >
          {phase === "idle" ? (
            <View className="reaction-state">
              <Text className="reaction-title">反应速度挑战</Text>
              <Text className="reaction-subtitle">变绿后立刻点击</Text>
              <View className="reaction-start-pill">
                <Text className="reaction-start-pill-text">开始测试</Text>
              </View>
            </View>
          ) : null}

          {phase === "waiting" ? (
            <View className="reaction-state">
              <Text className="reaction-wait-title">准备</Text>
              <Text className="reaction-wait-subtitle">变绿后点击屏幕</Text>
            </View>
          ) : null}

          {phase === "go" ? (
            <View className="reaction-state">
              <Text className="reaction-go-title">点！</Text>
              <Text className="reaction-go-subtitle">越快越好</Text>
            </View>
          ) : null}

          {phase === "early" ? (
            <View className="reaction-state">
              <Text className="reaction-early-title">抢跑了！</Text>
              <Text className="reaction-early-subtitle">还没变绿就点了</Text>
              <View
                className="reaction-action-btn"
                onClick={startRound}
                ariaLabel="重新开始反应测试"
              >
                <Text className="reaction-action-btn-text">重新开始</Text>
              </View>
            </View>
          ) : null}

          {phase === "result" ? (
            <View className="reaction-state">
              <Text className="reaction-result-caption">你的反应时间</Text>
              <View className="reaction-result-metric">
                <Text className="reaction-result-number">{`${resultMs ?? 0}`}</Text>
                <Text className="reaction-result-unit">毫秒</Text>
              </View>
              <Text className="reaction-result-age">{evaluation?.ageText ?? ""}</Text>
              <Text className="reaction-result-tier">
                {evaluation ? `${evaluation.tierLabel} · ${evaluation.tierComment}` : ""}
              </Text>
              <View
                className="reaction-action-btn"
                onClick={startRound}
                ariaLabel="再来一次反应测试"
              >
                <Text className="reaction-action-btn-text">再来一次</Text>
              </View>
            </View>
          ) : null}
        </View>
      </View>
      <View className="widget-footer reaction-footer">
        <View
          className="reaction-landing-link"
          onClick={handleOpenLanding}
          ariaLabel="查看反应年龄"
        >
          <Text className="reaction-landing-link-text">查看反应年龄</Text>
        </View>
      </View>
    </View>
  );
}
