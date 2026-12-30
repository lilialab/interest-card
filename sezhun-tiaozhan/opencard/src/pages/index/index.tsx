import { useCallback, useEffect, useRef, useState } from "react";
import { View, Text } from "@tarojs/components";
import Taro, { useCardTaro } from "@tarojs/taro";
import "./index.css";

type CardStatus = "playing" | "won" | "lost";

type BoardSpec = {
  level: number;
  baseColor: string;
  oddIndex: number;
  oddOpacity: number;
};

type GameState = {
  status: CardStatus;
  board: BoardSpec;
  winCopyIndex?: number;
};

type FeedbackState = {
  type: "correct" | "wrong";
  index: number;
};

type ScorePopState = {
  id: number;
  index: number;
  text: string;
};

type LayoutSize = {
  rootWidth: number;
  stageWidth: number;
  stageHeight: number;
};

type RectResult = {
  width?: number;
  height?: number;
} | null;

type SfxAudio = {
  src: string;
  volume: number;
  obeyMuteSwitch: boolean;
  play: () => void;
  stop: () => void;
  destroy: () => void;
};

const BOARD_CELL_COUNT = 16;
const COLOR_PALETTE = [
  "#F25F5C",
  "#FFB703",
  "#2EC4B6",
  "#4CC9F0",
  "#4361EE",
  "#9B5DE5",
  "#F15BB5",
  "#8AC926",
  "#FF7B00",
  "#00BBF9",
  "#06D6A0",
  "#FB8500",
  "#7B2CBF",
  "#00F5D4",
  "#F72585",
  "#E63946",
];
const MAX_LEVEL = 16;
const ODD_OPACITY_START = 0.72;
const ODD_OPACITY_STEP = 0.02;
const ODD_OPACITY_LIMIT = 0.96;
const PRAISE_TIERS = [
  { maxLevel: 4, words: ["好棒", "不错", "漂亮", "稳"] },
  { maxLevel: 9, words: ["厉害", "眼力好", "太强", "准"] },
  { maxLevel: Number.POSITIVE_INFINITY, words: ["绝了", "神眼", "逆天", "火眼"] },
];
const CORRECT_FEEDBACK_MS = 150;
const WRONG_FEEDBACK_MS = 150;
const SCORE_POP_MS = 420;
const WIN_COPY_LIST = [
  {
    eyebrow: "通关成功",
    title: "恭喜通关",
    desc: "16 关全过，色差只剩 4% 都被你揪出来了，这眼力得配专业设备和训练吧！",
  },
  {
    eyebrow: "色差大师",
    title: "全部看穿",
    desc: "最后一关色差只有 4%，肉眼能过 16 关，建议直接去做色彩检测仪。",
  },
  {
    eyebrow: "通关成功",
    title: "你是人形色卡吗",
    desc: "从色差 28% 一路肝到 4%，没有专业设备和训练真做不到，太逆天了！",
  },
];
const SFX_CORRECT_URL =
  "https://lf-aihub.douyinvod.com/obj/developer/card_7724539295142546212_ext/153f7efc6386.wav";
const SFX_WRONG_URL =
  "https://lf-aihub.douyinvod.com/obj/developer/card_7724539295142546212_ext/1026633871df.wav";
const SFX_VOLUME = 0.7;

function pickDifferentIndex(length: number, exclude?: number): number {
  if (length <= 1) {
    return 0;
  }
  let index = Math.floor(Math.random() * length);
  if (exclude !== undefined && index === exclude) {
    index =
      (exclude + 1 + Math.floor(Math.random() * (length - 1))) % length;
  }
  return index;
}

function getOddOpacity(level: number): number {
  return Math.min(
    ODD_OPACITY_LIMIT,
    ODD_OPACITY_START + (level - 1) * ODD_OPACITY_STEP,
  );
}

function pickPraise(level: number, previous?: string): string {
  const tier = PRAISE_TIERS.find((item) => level <= item.maxLevel);
  const words = tier ? tier.words : PRAISE_TIERS[0].words;
  const candidates = words.filter((word) => word !== previous);
  const pool = candidates.length > 0 ? candidates : words;
  return pool[pickDifferentIndex(pool.length)];
}

function createBoard(level: number, prev?: BoardSpec): BoardSpec {
  const prevColorIndex = prev ? COLOR_PALETTE.indexOf(prev.baseColor) : -1;
  const colorIndex = pickDifferentIndex(
    COLOR_PALETTE.length,
    prevColorIndex >= 0 ? prevColorIndex : undefined,
  );
  const oddIndex = pickDifferentIndex(BOARD_CELL_COUNT, prev?.oddIndex);
  return {
    level,
    baseColor: COLOR_PALETTE[colorIndex],
    oddIndex,
    oddOpacity: getOddOpacity(level),
  };
}

export default function IndexPage() {
  const taroRef = useRef<openCardTaro>();
  const correctAudioRef = useRef<SfxAudio | null>(null);
  const wrongAudioRef = useRef<SfxAudio | null>(null);
  const mountedRef = useRef(true);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const popTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const popIdRef = useRef(0);
  const lastPraiseRef = useRef<string | undefined>(undefined);
  const lockRef = useRef(false);
  const [game, setGame] = useState<GameState>(() => ({
    status: "playing",
    board: createBoard(1),
  }));
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [scorePop, setScorePop] = useState<ScorePopState | null>(null);
  const [layout, setLayout] = useState<LayoutSize>({
    rootWidth: 0,
    stageWidth: 0,
    stageHeight: 0,
  });

  useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (feedbackTimerRef.current !== null) {
        clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = null;
      }
      if (popTimerRef.current !== null) {
        clearTimeout(popTimerRef.current);
        popTimerRef.current = null;
      }
    };
  }, []);

  const updateLayout = useCallback((patch: Partial<LayoutSize>) => {
    if (!mountedRef.current) {
      return;
    }
    setLayout((prev) => {
      const next = { ...prev, ...patch };
      if (
        next.rootWidth === prev.rootWidth &&
        next.stageWidth === prev.stageWidth &&
        next.stageHeight === prev.stageHeight
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  const measureLayout = useCallback(
    (taro: openCardTaro) => {
      Taro.nextTick(() => {
        taro
          .createSelectorQuery()
          .select("#card-root")
          .boundingClientRect()
          .exec((result) => {
            const rect = result?.[0] as RectResult;
            if (rect && typeof rect.width === "number") {
              updateLayout({ rootWidth: Math.floor(rect.width) });
            }
          });
        taro
          .createSelectorQuery()
          .select("#board-stage")
          .boundingClientRect()
          .exec((result) => {
            const rect = result?.[0] as RectResult;
            if (
              rect &&
              typeof rect.width === "number" &&
              typeof rect.height === "number"
            ) {
              updateLayout({
                stageWidth: Math.floor(rect.width),
                stageHeight: Math.floor(rect.height),
              });
            }
          });
      });
    },
    [updateLayout],
  );

  useCardTaro((taro) => {
    taroRef.current = taro;
    measureLayout(taro);
    const correctAudio =
      taro.createInnerAudioContext() as unknown as SfxAudio;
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
    const taro = taroRef.current;
    if (taro) {
      measureLayout(taro);
    }
  }, [game.status, measureLayout]);

  const { status, board } = game;
  const compact = layout.rootWidth > 0 ? layout.rootWidth < 356 : true;
  const hasStageBox = layout.stageWidth > 0 && layout.stageHeight > 0;
  const fallbackBoardSize = compact ? 185 : 317;
  const boardSize = hasStageBox
    ? Math.max(0, Math.floor(Math.min(layout.stageWidth, layout.stageHeight)))
    : fallbackBoardSize;
  const gapClass = compact ? "color-board-gap-sm" : "color-board-gap-md";
  const playSfx = useCallback((audio: SfxAudio | null) => {
    if (!audio) {
      return;
    }
    audio.stop();
    audio.play();
  }, []);

  const handleCellClick = useCallback(
    (index: number) => {
      if (game.status !== "playing" || lockRef.current) {
        return;
      }
      const isCorrect = index === game.board.oddIndex;
      lockRef.current = true;
      setFeedback({ type: isCorrect ? "correct" : "wrong", index });
      playSfx(isCorrect ? correctAudioRef.current : wrongAudioRef.current);
      if (isCorrect) {
        if (popTimerRef.current !== null) {
          clearTimeout(popTimerRef.current);
        }
        popIdRef.current += 1;
        const praise = pickPraise(game.board.level, lastPraiseRef.current);
        lastPraiseRef.current = praise;
        setScorePop({
          id: popIdRef.current,
          index,
          text: praise,
        });
        popTimerRef.current = setTimeout(() => {
          popTimerRef.current = null;
          if (mountedRef.current) {
            setScorePop(null);
          }
        }, SCORE_POP_MS);
      }
      feedbackTimerRef.current = setTimeout(
        () => {
          feedbackTimerRef.current = null;
          if (!mountedRef.current) {
            return;
          }
          setFeedback(null);
          setGame((prev) => {
            if (prev.status !== "playing") {
              return prev;
            }
            if (isCorrect) {
              if (prev.board.level >= MAX_LEVEL) {
                return {
                  status: "won",
                  board: prev.board,
                  winCopyIndex: pickDifferentIndex(WIN_COPY_LIST.length),
                };
              }
              return {
                status: "playing",
                board: createBoard(prev.board.level + 1, prev.board),
              };
            }
            return { ...prev, status: "lost" };
          });
          if (isCorrect) {
            lockRef.current = false;
          }
        },
        isCorrect ? CORRECT_FEEDBACK_MS : WRONG_FEEDBACK_MS,
      );
    },
    [game.status, game.board.oddIndex, playSfx],
  );

  const handleRestart = useCallback(() => {
    if (feedbackTimerRef.current !== null) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    if (popTimerRef.current !== null) {
      clearTimeout(popTimerRef.current);
      popTimerRef.current = null;
    }
    lockRef.current = false;
    lastPraiseRef.current = undefined;
    correctAudioRef.current?.stop();
    wrongAudioRef.current?.stop();
    setFeedback(null);
    setScorePop(null);
    setGame({
      status: "playing",
      board: createBoard(1),
    });
  }, []);

  const level = board.level;
  const levelText = `第 ${level} 关`;
  const winCopy = WIN_COPY_LIST[game.winCopyIndex ?? 0];
  const boardClass = `color-board ${gapClass}`;
  const boardStyle = {
    width: `${boardSize}px`,
    height: `${boardSize}px`,
  };
  const playGap = compact ? 6 : 8;
  const popCellSize = Math.max(0, (boardSize - playGap * 3) / 4);
  const scorePopStyle = scorePop
    ? {
        left: `${(scorePop.index % 4) * (popCellSize + playGap)}px`,
        top: `${Math.floor(scorePop.index / 4) * (popCellSize + playGap)}px`,
        width: `${popCellSize}px`,
        height: `${popCellSize}px`,
      }
    : undefined;

  return (
    <View
      id="card-root"
      className={compact ? "widget-root card-root-compact" : "widget-root"}
    >
      {status === "playing" ? (
        <View className="widget-header card-hud">
          <Text className="hud-value">{levelText}</Text>
        </View>
      ) : null}
      <View
        className="widget-body card-body"
        __lynx_timing_flag="__lynx_timing_actual_fmp"
      >
        {status === "playing" ? (
          <Text className="card-hint">找出颜色不同的方块，点错即结束</Text>
        ) : null}
        {status === "playing" ? (
          <View id="board-stage" className="board-stage">
            <View className="board-wrap" style={boardStyle}>
              <View className={boardClass}>
                {Array.from({ length: BOARD_CELL_COUNT }, (_, index) => {
                  const isOdd = index === board.oddIndex;
                  const isFeedbackCell =
                    feedback !== null && feedback.index === index;
                  const cellClass =
                    isFeedbackCell && feedback
                      ? `color-cell color-cell-${feedback.type}`
                      : "color-cell";
                  const cellStyle: {
                    backgroundColor: string;
                    opacity?: number;
                  } = {
                    backgroundColor: board.baseColor,
                  };
                  if (isFeedbackCell) {
                    cellStyle.opacity = 1;
                  } else if (isOdd) {
                    cellStyle.opacity = board.oddOpacity;
                  }
                  return (
                    <View
                      key={index}
                      className={cellClass}
                      style={cellStyle}
                      onClick={() => {
                        handleCellClick(index);
                      }}
                    />
                  );
                })}
              </View>
              {scorePop && scorePopStyle ? (
                <View
                  key={scorePop.id}
                  className="score-pop-layer"
                  style={scorePopStyle}
                >
                  <Text className="score-pop-text">{scorePop.text}</Text>
                </View>
              ) : null}
            </View>
          </View>
        ) : (
          <View className="result-screen">
            <Text className="result-eyebrow">
              {status === "won" ? winCopy.eyebrow : "挑战结束"}
            </Text>
            <Text
              className={
                status === "won"
                  ? "result-title result-title-win"
                  : "result-title result-title-lose"
              }
            >
              {status === "won" ? winCopy.title : `遗憾止步第 ${level} 关`}
            </Text>
            <Text className="result-desc">
              {status === "won"
                ? winCopy.desc
                : "再来一局，把场子找回来"}
            </Text>
            <View className="result-actions">
              <View className="restart-button" onClick={handleRestart}>
                <Text className="restart-button-text">再来一局</Text>
              </View>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
