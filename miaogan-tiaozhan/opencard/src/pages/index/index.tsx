import { useEffect, useRef, useState } from "react";
import { View, Text, Button } from "@tarojs/components";
import { useCardTaro, useDidHide, useDidShow } from "@tarojs/taro";
import {
  resolveNavigateMiniProgramEnvType,
  type NavigateMiniProgramEnvType,
} from "@open-dy/vibecoding-sdk-opencard/interest-card/runtime/opencard";
import { useImmersiveSafeArea } from "../../hooks/useImmersiveSafeArea";
import "./index.css";

type Phase = "idle" | "running" | "result";
type RoundResult = { elapsedMs: number; diffMs: number };
type GradeTone = "easter" | "success" | "neutral" | "warning" | "error";
type Grade = { key: string; name: string; tone: GradeTone };

const DIAL_TICKS = Array.from({ length: 48 }, (_, index) => index);
const SIDE_TICKS = Array.from({ length: 18 }, (_, index) => index);
const REPORT_FAIL_DELAY = 1200;
const REPORT_ERROR_RESET = 2000;

function pickTarget(excludeTenths?: number) {
  let tenths = Math.floor(Math.random() * 31) + 30;
  while (excludeTenths !== undefined && tenths === excludeTenths) {
    tenths = Math.floor(Math.random() * 31) + 30;
  }
  return tenths;
}

function formatTarget(tenths: number) {
  return tenths % 10 === 0 ? `${tenths / 10}` : `${(tenths / 10).toFixed(1)}`;
}

function formatFixedSeconds(ms: number) {
  return (Math.abs(ms) / 1000).toFixed(2);
}

function resolveGrade(diffMs: number): Grade {
  if (Math.abs(diffMs) < 5) return { key: "perfect", name: "硬核零误差", tone: "easter" };
  const absMs = Math.abs(diffMs);
  if (absMs <= 100) return { key: "metronome", name: "传说 · 人形原子钟", tone: "success" };
  if (absMs <= 250) return { key: "master", name: "大师 · 时间管理大师", tone: "success" };
  if (absMs <= 500) return { key: "calibrator", name: "高手 · 稳得像开了挂", tone: "neutral" };
  if (absMs <= 1000) return { key: "steady", name: "入门 · 差不多先生", tone: "warning" };
  return { key: "vibes", name: "翻车 · 时间感知离线", tone: "error" };
}

function gradeClassName(tone: GradeTone) {
  if (tone === "easter") return "ms-result-grade ms-result-grade-easter";
  if (tone === "success") return "ms-result-grade ms-result-grade-success";
  if (tone === "warning") return "ms-result-grade ms-result-grade-warning";
  if (tone === "error") return "ms-result-grade ms-result-grade-error";
  return "ms-result-grade ms-result-grade-neutral";
}

export default function IndexPage() {
  const { top, bottom } = useImmersiveSafeArea();
  const [targetTenths, setTargetTenths] = useState<number>(() => pickTarget());
  const [nextTargetTenths, setNextTargetTenths] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<RoundResult | null>(null);
  const [hidden, setHidden] = useState(false);
  const [envVersion, setEnvVersion] = useState<NavigateMiniProgramEnvType>();
  const [reportError, setReportError] = useState(false);
  const startAtRef = useRef(0);
  const reportFailTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reportResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useCardTaro((taro) => {
    setEnvVersion(resolveNavigateMiniProgramEnvType(taro));
  });

  function clearReportTimers() {
    if (reportFailTimerRef.current !== null) {
      clearTimeout(reportFailTimerRef.current);
      reportFailTimerRef.current = null;
    }
    if (reportResetTimerRef.current !== null) {
      clearTimeout(reportResetTimerRef.current);
      reportResetTimerRef.current = null;
    }
  }

  useEffect(() => clearReportTimers, []);

  useDidHide(() => {
    setHidden(true);
    clearReportTimers();
    setReportError(false);
  });

  useDidShow(() => {
    setHidden(false);
  });

  const running = phase === "running" && !hidden;
  const targetLabel = formatTarget(targetTenths);
  const targetFull = (targetTenths / 10).toFixed(2);
  const grade = result ? resolveGrade(result.diffMs) : null;
  const actualFull = result ? (result.elapsedMs / 1000).toFixed(2) : "";
  const reportErrorActive = reportError && !hidden;
  const isPerfect = Boolean(result && Math.abs(result.diffMs) < 5);
  const perfectMotion = isPerfect && !hidden;
  const directionLabel = result
    ? isPerfect
      ? "正好"
      : result.diffMs < 0
        ? "早了"
        : "晚了"
    : "";
  const reportPath =
    result && grade
      ? `pages/index/index?targetMs=${targetTenths * 100}&elapsedMs=${Math.round(
          result.elapsedMs,
        )}&diffMs=${Math.round(result.diffMs)}&grade=${encodeURIComponent(
          grade.key,
        )}&gradeName=${encodeURIComponent(grade.name)}`
      : "pages/index/index";

  function handleDialClick() {
    if (phase === "idle") {
      startAtRef.current = Date.now();
      setPhase("running");
      return;
    }
    if (phase === "running") {
      const elapsedMs = Date.now() - startAtRef.current;
      const diffMs = elapsedMs - targetTenths * 100;
      setResult({ elapsedMs, diffMs });
      setNextTargetTenths(pickTarget(targetTenths));
      setPhase("result");
    }
  }

  function handleNextRound() {
    if (phase !== "result" || nextTargetTenths === null) return;
    clearReportTimers();
    setReportError(false);
    setTargetTenths(nextTargetTenths);
    setNextTargetTenths(null);
    setResult(null);
    startAtRef.current = Date.now();
    setPhase("running");
  }

  function handleReportClick() {
    clearReportTimers();
    setReportError(false);
    reportFailTimerRef.current = setTimeout(() => {
      reportFailTimerRef.current = null;
      setReportError(true);
      reportResetTimerRef.current = setTimeout(() => {
        reportResetTimerRef.current = null;
        setReportError(false);
      }, REPORT_ERROR_RESET);
    }, REPORT_FAIL_DELAY);
  }

  return (
    <View className="widget-root widget-root-immersive">
      <View className="ms-backdrop">
        <View
          className={running ? "ms-backdrop-glow ms-backdrop-glow-running" : "ms-backdrop-glow"}
        />
        <View className="ms-edge-ticks ms-edge-ticks-left">
          {SIDE_TICKS.map((index) => (
            <View className="ms-edge-tick" key={index} />
          ))}
        </View>
        <View className="ms-edge-ticks ms-edge-ticks-right">
          {SIDE_TICKS.map((index) => (
            <View className="ms-edge-tick" key={index} />
          ))}
        </View>
        <View className="ms-bottom-scrim" />
      </View>

      <View
        className="widget-content-immersive"
        style={{ paddingTop: `${top + 12}px`, paddingBottom: `${bottom}px` }}
      >
        <View
          className="widget-body widget-adaptive ms-body"
          __lynx_timing_flag="__lynx_timing_actual_fmp"
        >
          <View className="ms-topbar">
            <Text className="ms-brand">秒感</Text>
          </View>

          <View className="ms-stage">
            {phase === "result" ? null : (
              <View className="ms-target-row">
                <Text className="ms-target-value">{targetLabel}</Text>
                <Text className="ms-target-unit">秒</Text>
              </View>
            )}

            {phase === "result" && result && grade ? (
              <View className={isPerfect ? "ms-result ms-result-easter" : "ms-result"}>
                <View
                  className={
                    perfectMotion ? "ms-result-row ms-result-row-easter" : "ms-result-row"
                  }
                >
                  <View className="ms-result-dir">
                    <Text className="ms-result-dir-text">{directionLabel}</Text>
                  </View>
                  <Text className="ms-result-value">{formatFixedSeconds(result.diffMs)}</Text>
                  <Text className="ms-result-unit">秒</Text>
                </View>
                <Text
                  className={
                    perfectMotion
                      ? `${gradeClassName(grade.tone)} ms-result-grade-easter-motion`
                      : gradeClassName(grade.tone)
                  }
                >
                  {grade.name}
                </Text>
                {isPerfect ? (
                  <Text className="ms-easter-sub">硬件与软件的双重不可能</Text>
                ) : null}
                {isPerfect ? null : (
                  <View className="ms-result-meta">
                    <Text className="ms-result-meta-label">目标 </Text>
                    <Text className="ms-result-meta-num">{targetFull}</Text>
                    <Text className="ms-result-meta-label"> 秒 · 实测 </Text>
                    <Text className="ms-result-meta-num">{actualFull}</Text>
                    <Text className="ms-result-meta-label"> 秒</Text>
                  </View>
                )}
              </View>
            ) : null}

            {phase === "result" ? null : (
              <View className="ms-dial-wrap">
                <View className="ms-dial-ticks">
                  {DIAL_TICKS.map((index) => (
                    <View
                      className={
                        index % 6 === 0 ? "ms-dial-tick ms-dial-tick-major" : "ms-dial-tick"
                      }
                      key={index}
                      style={{ transform: `rotate(${index * 7.5}deg)` }}
                    />
                  ))}
                </View>
                {running ? (
                  <View className="ms-pulse-rings">
                    <View className="ms-pulse-ring ms-pulse-ring-a" />
                    <View className="ms-pulse-ring ms-pulse-ring-b" />
                  </View>
                ) : null}
                <View
                  className={phase === "running" ? "ms-dial-pad ms-dial-pad-running" : "ms-dial-pad"}
                  onClick={handleDialClick}
                  ariaLabel={phase === "running" ? "停止" : "开始"}
                >
                  <View
                    className={
                      phase === "running" ? "ms-dial-face ms-dial-face-running" : "ms-dial-face"
                    }
                  >
                    <Text
                      className={
                        phase === "running"
                          ? "ms-dial-label ms-dial-label-running"
                          : "ms-dial-label"
                      }
                    >
                      {phase === "running" ? "停止" : "开始"}
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </View>

          {phase === "result" && result && grade ? (
            <View className="ms-footer">
              {nextTargetTenths !== null ? (
                <View className="ms-next-preview">
                  <Text className="ms-next-preview-label">下一局目标 </Text>
                  <Text className="ms-next-preview-num">{formatTarget(nextTargetTenths)}</Text>
                  <Text className="ms-next-preview-label"> 秒</Text>
                </View>
              ) : null}
              <View className="ms-next" onClick={handleNextRound} ariaLabel="开始下一局">
                <Text className="ms-next-text">开始下一局</Text>
              </View>
              <Button
                className={
                  reportErrorActive ? "ms-report-btn ms-report-btn-error" : "ms-report-btn"
                }
                hideBorder
                openType="navigateToMiniProgram"
                disabled={!envVersion}
                data-app-id={APP_ID}
                data-path={reportPath}
                data-env-version={envVersion}
                onClick={handleReportClick}
              >
                <Text
                  className={
                    reportErrorActive
                      ? "ms-report-text ms-report-text-error"
                      : "ms-report-text"
                  }
                >
                  {reportErrorActive ? "打开失败，再点一次" : "查看秒感报告 ›"}
                </Text>
              </Button>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}
