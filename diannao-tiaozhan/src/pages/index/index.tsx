import { useState } from 'react'
import Taro, { useDidShow, useShareAppMessage } from '@tarojs/taro'
import { View, Text } from '@tarojs/components'
import { CustomNavSpace } from '@/components/custom-nav-space'
import { questionBank } from '@/data/question-bank'
import type { QuestionItem } from '@/data/types'

const TOTAL_QUESTIONS = 8
const OPTION_KEYS = ['A', 'B'] as const
const SHARE_COPY = '转发给那个总说自己懂电脑的朋友'
const SHARE_TITLE = '电脑段位测试｜8 题测出你的电脑段位'
const SHARE_PATH = '/pages/index/index'
const RESULT_STORAGE_KEY = 'diannao_tiaozhan_landing_state_v1'

type AnswerOption = 0 | 1

type QuizRank = {
  prefix: string
  subtitle: string
  comment: string
  amber?: boolean
}

const QUIZ_RANKS: QuizRank[] = [
  { prefix: '黑铁', subtitle: '重启玄学家', comment: '遇事不决先重启，电脑和你都冷静一下。' },
  { prefix: '青铜', subtitle: '快捷键收藏家', comment: '快捷键背了一堆，关键时刻还是会找鼠标。' },
  { prefix: '白银', subtitle: '办公室求助热线', comment: '电脑一出问题，你比同事更想先找人问问。' },
  { prefix: '黄金', subtitle: '电脑城砍价选手', comment: '配置单能看懂一半，砍价先砍五百。' },
  { prefix: '铂金', subtitle: '全家首席运维', comment: '亲戚朋友的电脑问题，最后都会转接到你。' },
  { prefix: '钻石', subtitle: '人形任务管理器', comment: '哪个进程在偷吃内存，你一眼就能看出来。' },
  { prefix: '大师', subtitle: '工位最后防线', comment: '工位出现玄学故障，大家默认先喊你。' },
  { prefix: '宗师', subtitle: '机房传说', comment: '你路过的地方，网速都好像变快了一点。' },
  {
    prefix: '王者',
    subtitle: '零失误图灵',
    comment: '八题全中，建议直接接管全公司 IT 工位。',
    amber: true,
  },
]

const QUESTION_MAP = new Map(questionBank.questions.map((item) => [item.id, item]))

type QuizResultState = {
  questionIds: string[]
  answers: AnswerOption[]
  correctCount: number
  rankId: number
  updatedAt: number
}

type LandingState = {
  result: QuizResultState | null
  updatedAt: number
}

type ReviewItem = {
  question: QuestionItem
  selected: AnswerOption
  isCorrect: boolean
  order: number
}

function getRank(rankId: number): QuizRank {
  const safeIndex = Math.max(0, Math.min(QUIZ_RANKS.length - 1, rankId))
  return QUIZ_RANKS[safeIndex]
}

function parseNonNegativeInteger(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw >= 0 ? raw : null
  }
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return null
  const value = Number(raw)
  return Number.isSafeInteger(value) ? value : null
}

function parseTimestamp(raw: unknown): number | null {
  const value = parseNonNegativeInteger(raw)
  return value !== null && value > 0 ? value : null
}

function splitList(raw: string): string[] | null {
  if (raw === '') return []
  const items = raw.split('.')
  if (items.some((item) => item.length === 0)) return null
  return items
}

function isValidResultState(value: unknown): value is QuizResultState {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<QuizResultState>
  if (!Number.isSafeInteger(candidate.updatedAt) || (candidate.updatedAt ?? 0) <= 0) {
    return false
  }
  if (!Array.isArray(candidate.questionIds) || !Array.isArray(candidate.answers)) {
    return false
  }
  if (
    candidate.questionIds.length !== TOTAL_QUESTIONS ||
    candidate.answers.length !== TOTAL_QUESTIONS
  ) {
    return false
  }
  if (candidate.questionIds.some((id) => typeof id !== 'string')) return false
  const ids = candidate.questionIds as string[]
  if (new Set(ids).size !== TOTAL_QUESTIONS) return false
  const questions = ids.map((id) => QUESTION_MAP.get(id))
  if (questions.some((item) => item === undefined)) return false
  if (!candidate.answers.every((answer) => answer === 0 || answer === 1)) return false
  const answers = candidate.answers as AnswerOption[]
  const computedCorrect = questions.reduce<number>(
    (sum, item, index) => sum + (item && answers[index] === item.answer ? 1 : 0),
    0,
  )
  return candidate.correctCount === computedCorrect && candidate.rankId === computedCorrect
}

function isValidLandingState(value: unknown): value is LandingState {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<LandingState>
  if (!Number.isSafeInteger(candidate.updatedAt) || (candidate.updatedAt ?? 0) < 0) {
    return false
  }
  if (candidate.result === null) return true
  if (!isValidResultState(candidate.result)) return false
  return candidate.result.updatedAt === candidate.updatedAt
}

function parseIncomingState(query: Record<string, unknown> | undefined): LandingState | null {
  if (!query) return null
  const rawQ = query.q
  const rawA = query.a
  const updatedAt = parseTimestamp(query.t)
  if (updatedAt === null || typeof rawQ !== 'string' || typeof rawA !== 'string') return null
  if (rawQ === '' && rawA === '') {
    return { result: null, updatedAt }
  }
  const questionIds = splitList(rawQ)
  const answersRaw = splitList(rawA)
  if (!questionIds || !answersRaw) return null
  const correctCount = parseNonNegativeInteger(query.c)
  const rankId = parseNonNegativeInteger(query.r)
  if (correctCount === null || rankId === null) return null
  if (answersRaw.some((item) => item !== '0' && item !== '1')) return null
  const answers = answersRaw.map((item) => (item === '1' ? 1 : 0)) as AnswerOption[]
  const candidate: QuizResultState = {
    questionIds,
    answers,
    correctCount,
    rankId,
    updatedAt,
  }
  if (!isValidResultState(candidate)) return null
  return { result: candidate, updatedAt }
}

function readSavedState(): LandingState {
  try {
    const stored: unknown = Taro.getStorageSync(RESULT_STORAGE_KEY)
    if (isValidLandingState(stored)) return stored
  } catch (error) {
    console.error('落地页状态读取失败', error)
  }
  return { result: null, updatedAt: 0 }
}

function resolveLandingState(): LandingState {
  const saved = readSavedState()
  let query: Record<string, unknown> | undefined
  try {
    const options = Taro.getEnterOptionsSync()
    query = options?.query as Record<string, unknown> | undefined
  } catch (error) {
    console.error('落地页入口参数读取失败', error)
  }
  const incoming = parseIncomingState(query)
  if (incoming && incoming.updatedAt > saved.updatedAt) {
    try {
      Taro.setStorageSync(RESULT_STORAGE_KEY, incoming)
    } catch (error) {
      console.error('落地页状态保存失败', error)
    }
    return incoming
  }
  return saved
}

function rankRowClassName(index: number, isCurrent: boolean, amber: boolean) {
  const classes = [
    'flex flex-row items-center justify-between gap-3 px-3 py-3',
    index < QUIZ_RANKS.length - 1 ? 'border-b border-[rgba(61,240,138,0.1)]' : '',
  ]
  if (isCurrent) {
    classes.push(
      amber
        ? 'border-l-2 border-l-[#FFC857] bg-[rgba(255,200,87,0.12)]'
        : 'border-l-2 border-l-[#3DF08A] bg-[rgba(61,240,138,0.1)]',
    )
  } else {
    classes.push('border-l-2 border-l-transparent')
  }
  return classes.filter(Boolean).join(' ')
}

export default function Index() {
  const [landingState, setLandingState] = useState<LandingState>(resolveLandingState)

  useDidShow(() => {
    const next = resolveLandingState()
    setLandingState((current) => (next.updatedAt > current.updatedAt ? next : current))
  })

  useShareAppMessage(() => ({
    title: SHARE_TITLE,
    path: SHARE_PATH,
  }))

  const result = landingState.result
  const rank = result ? getRank(result.rankId) : null
  const reviewItems: ReviewItem[] = result
    ? result.questionIds
        .map((id, index) => {
          const question = QUESTION_MAP.get(id)
          if (!question) return null
          const selected = result.answers[index]
          return {
            question,
            selected,
            isCorrect: selected === question.answer,
            order: index + 1,
          }
        })
        .filter((item): item is ReviewItem => item !== null)
    : []

  return (
    <View className="relative flex min-h-screen flex-col overflow-hidden bg-[#0B120E]">
      <View className="landing-bg-glow" />
      <View className="landing-bg-grid" />
      <View className="landing-bg-scanlines" />
      <View className="relative z-10 flex flex-1 flex-col">
        <CustomNavSpace />
        <View className="flex flex-col px-6 pb-10 pt-4">
          <View className="flex flex-row items-end justify-between gap-4">
            <View className="flex flex-col gap-1.5">
              <Text className="block text-xl font-semibold leading-7 text-[#E8F5EE]">
                电脑段位测试
              </Text>
              <View className="h-0.5 w-7 rounded-full bg-[#3DF08A]" />
            </View>
            <Text
              className={
                rank?.amber
                  ? 'block pb-0.5 font-mono text-xs leading-4 text-[#FFC857]'
                  : 'block pb-0.5 font-mono text-xs leading-4 text-[rgba(61,240,138,0.72)]'
              }
            >
              {result ? 'RESULT REVIEW' : 'STANDBY'}
            </Text>
          </View>

          {result && rank ? (
            <View
              className={
                rank.amber
                  ? 'mt-5 flex flex-col gap-3 rounded-2xl border border-[rgba(255,200,87,0.4)] bg-[#0F1F18] px-5 py-5'
                  : 'mt-5 flex flex-col gap-3 rounded-2xl border border-[rgba(61,240,138,0.22)] bg-[#0F1F18] px-5 py-5'
              }
            >
              <Text className="block font-mono text-xs leading-4 text-[rgba(232,245,238,0.5)]">
                本次测试结果
              </Text>
              <View className="flex flex-col gap-1">
                <Text
                  className={
                    rank.amber
                      ? 'block text-5xl font-semibold leading-tight text-[#FFC857]'
                      : 'block text-5xl font-semibold leading-tight text-[#3DF08A]'
                  }
                >
                  {rank.prefix}
                </Text>
                <Text className="block text-xl font-semibold leading-7 text-[#E8F5EE]">
                  {`· ${rank.subtitle}`}
                </Text>
              </View>
              <Text
                className={
                  rank.amber
                    ? 'block font-mono text-xl font-semibold leading-7 text-[#FFC857]'
                    : 'block font-mono text-xl font-semibold leading-7 text-[#E8F5EE]'
                }
              >
                {`答对 ${result.correctCount} / ${TOTAL_QUESTIONS}`}
              </Text>
              <View
                className={
                  rank.amber
                    ? 'h-px w-full bg-[rgba(255,200,87,0.4)]'
                    : 'h-px w-full bg-[rgba(61,240,138,0.35)]'
                }
              />
              <Text className="block text-sm leading-6 text-[rgba(232,245,238,0.72)]">
                {rank.comment}
              </Text>
              <View
                className={
                  rank.amber
                    ? 'border-l-2 border-[#FFC857] pl-3'
                    : 'border-l-2 border-[#3DF08A] pl-3'
                }
              >
                <Text className="block text-sm leading-5 text-[#E8F5EE]">{SHARE_COPY}</Text>
              </View>
            </View>
          ) : (
            <View className="mt-5 flex flex-col gap-3 rounded-2xl border border-[rgba(61,240,138,0.22)] bg-[#0F1F18] px-5 py-5">
              <Text className="block font-mono text-xs leading-4 text-[rgba(61,240,138,0.72)]">
                WAITING FOR RESULT
              </Text>
              <Text className="block text-2xl font-semibold leading-8 text-[#E8F5EE]">
                先完成一局测试
              </Text>
              <Text className="block text-sm leading-6 text-[rgba(232,245,238,0.72)]">
                回到卡片完成一局 8 题测试，在结果页点击「查看答案与解析」，就能在这里看到你的段位与逐题解析。
              </Text>
            </View>
          )}

          {result ? (
            <View className="mt-8 flex flex-col">
              <View className="flex flex-row items-end justify-between gap-3 border-b border-[rgba(61,240,138,0.22)] pb-3">
                <View className="flex flex-col gap-1">
                  <Text className="block text-lg font-semibold leading-6 text-[#E8F5EE]">
                    逐题解析
                  </Text>
                  <Text className="block text-xs leading-4 text-[rgba(232,245,238,0.5)]">
                    按本局作答顺序
                  </Text>
                </View>
                <Text className="block font-mono text-sm leading-5 text-[rgba(61,240,138,0.85)]">
                  {`${result.correctCount} / ${TOTAL_QUESTIONS}`}
                </Text>
              </View>
              {reviewItems.map((item, index) => {
                const isFinale = index === TOTAL_QUESTIONS - 1
                const starAmber = item.question.difficulty >= 5
                const questionIndexClass = starAmber
                  ? 'block font-mono text-sm font-semibold leading-5 text-[#FFC857]'
                  : 'block font-mono text-sm font-semibold leading-5 text-[#3DF08A]'
                return (
                  <View
                    key={item.question.id}
                    className={
                      index === reviewItems.length - 1
                        ? 'flex flex-col py-5'
                        : 'flex flex-col border-b border-[rgba(61,240,138,0.15)] py-5'
                    }
                  >
                    <View className="flex flex-row items-center justify-between gap-2">
                      <View className="flex flex-row items-center gap-2">
                        <Text className={questionIndexClass}>
                          {String(item.order).padStart(2, '0')}
                        </Text>
                        <View className="flex flex-row items-center gap-0.5">
                          {Array.from({ length: item.question.difficulty }, (_, starIndex) => (
                            <Text
                              key={`star-${starIndex}`}
                              className={
                                starAmber
                                  ? 'block text-sm leading-5 text-[#FFC857]'
                                  : 'block text-sm leading-5 text-[#3DF08A]'
                              }
                            >
                              ★
                            </Text>
                          ))}
                        </View>
                        {isFinale ? (
                          <Text className="block rounded bg-[#FFC857] px-1.5 py-0.5 text-xs font-semibold leading-4 text-[#06130C]">
                            压轴
                          </Text>
                        ) : null}
                      </View>
                      <View
                        className={
                          item.isCorrect
                            ? 'shrink-0 rounded-md border border-[rgba(61,240,138,0.45)] bg-[rgba(61,240,138,0.12)] px-2 py-1'
                            : 'shrink-0 rounded-md border border-[rgba(255,122,107,0.45)] bg-[rgba(255,122,107,0.12)] px-2 py-1'
                        }
                      >
                        <Text
                          className={
                            item.isCorrect
                              ? 'block text-xs font-semibold leading-4 text-[#3DF08A]'
                              : 'block text-xs font-semibold leading-4 text-[#FF9A8F]'
                          }
                        >
                          {item.isCorrect ? '✓ 答对' : '✗ 答错'}
                        </Text>
                      </View>
                    </View>
                    <Text className="mt-3 block text-base font-medium leading-6 text-[#E8F5EE]">
                      {item.question.question}
                    </Text>
                    <View className="mt-3 flex flex-col gap-2 rounded-lg border border-[rgba(61,240,138,0.12)] bg-[#0F1F18] px-3 py-2.5">
                      <View className="flex flex-row items-start gap-2">
                        <Text className="block w-14 shrink-0 text-xs leading-5 text-[rgba(232,245,238,0.55)]">
                          你的选择
                        </Text>
                        <Text
                          className={
                            item.isCorrect
                              ? 'block flex-1 text-sm leading-5 text-[#3DF08A]'
                              : 'block flex-1 text-sm leading-5 text-[#FF9A8F]'
                          }
                        >
                          {`[${OPTION_KEYS[item.selected]}] ${
                            item.question.options[item.selected]
                          }`}
                        </Text>
                      </View>
                      <View className="flex flex-row items-start gap-2">
                        <Text className="block w-14 shrink-0 text-xs leading-5 text-[rgba(232,245,238,0.55)]">
                          正确答案
                        </Text>
                        <Text className="block flex-1 text-sm leading-5 text-[#3DF08A]">
                          {`[${OPTION_KEYS[item.question.answer]}] ${
                            item.question.options[item.question.answer]
                          }`}
                        </Text>
                      </View>
                    </View>
                    <View className="mt-3 flex flex-row items-start gap-2">
                      <Text className="block w-10 shrink-0 text-xs leading-5 text-[rgba(61,240,138,0.8)]">
                        解析
                      </Text>
                      <Text className="block flex-1 text-sm leading-5 text-[rgba(232,245,238,0.72)]">
                        {item.question.explain}
                      </Text>
                    </View>
                  </View>
                )
              })}
            </View>
          ) : null}

          <View className="mt-10 flex flex-col">
            <View className="flex flex-row items-end justify-between gap-3 border-b border-[rgba(61,240,138,0.22)] pb-3">
              <View className="flex flex-col gap-1">
                <Text className="block text-lg font-semibold leading-6 text-[#E8F5EE]">
                  段位表
                </Text>
                <Text className="block text-xs leading-4 text-[rgba(232,245,238,0.5)]">
                  答对题数对应段位
                </Text>
              </View>
              <Text className="block pb-0.5 font-mono text-xs leading-4 text-[rgba(61,240,138,0.72)]">
                RANK TABLE
              </Text>
            </View>
            <View className="mt-3 flex flex-col overflow-hidden rounded-xl border border-[rgba(61,240,138,0.22)] bg-[#0F1F18]">
              <View className="flex flex-row items-center justify-between gap-3 border-b border-[rgba(61,240,138,0.12)] px-3 py-2">
                <Text className="block w-10 shrink-0 text-xs leading-4 text-[rgba(232,245,238,0.45)]">
                  答对
                </Text>
                <Text className="block flex-1 text-xs leading-4 text-[rgba(232,245,238,0.45)]">
                  段位 · 副称号
                </Text>
              </View>
              {QUIZ_RANKS.map((item, index) => {
                const isCurrent = result?.rankId === index
                const amber = Boolean(item.amber)
                return (
                  <View
                    key={item.prefix}
                    className={rankRowClassName(index, isCurrent, amber)}
                  >
                    <Text className="block w-10 shrink-0 font-mono text-sm leading-5 text-[rgba(232,245,238,0.55)]">
                      {`${index} 题`}
                    </Text>
                    <View className="flex min-w-0 flex-1 flex-row items-center gap-1.5">
                      <Text
                        className={
                          amber
                            ? 'block shrink-0 text-sm font-semibold leading-5 text-[#FFC857]'
                            : 'block shrink-0 text-sm font-semibold leading-5 text-[#E8F5EE]'
                        }
                      >
                        {item.prefix}
                      </Text>
                      <Text className="block shrink-0 text-sm leading-5 text-[rgba(232,245,238,0.5)]">
                        ·
                      </Text>
                      <Text className="block text-sm leading-5 text-[rgba(232,245,238,0.78)]">
                        {item.subtitle}
                      </Text>
                    </View>
                    {isCurrent ? (
                      <View
                        className={
                          amber
                            ? 'shrink-0 rounded bg-[#FFC857] px-1.5 py-0.5'
                            : 'shrink-0 rounded bg-[#3DF08A] px-1.5 py-0.5'
                        }
                      >
                        <Text className="block text-xs font-semibold leading-4 text-[#06130C]">
                          当前
                        </Text>
                      </View>
                    ) : null}
                  </View>
                )
              })}
            </View>
          </View>

          <View className="mt-8 flex flex-col gap-2 border-t border-[rgba(61,240,138,0.18)] pt-5">
            <Text className="block text-xs leading-5 text-[rgba(232,245,238,0.5)]">
              {`题库共 ${questionBank.questions.length} 题，每局随机抽 ${TOTAL_QUESTIONS} 题`}
            </Text>
            <Text className="block text-sm font-semibold leading-5 text-[#E8F5EE]">
              电脑段位测试
            </Text>
            <Text className="block text-xs leading-5 text-[rgba(232,245,238,0.55)]">
              想刷更高段位？回到卡片再测一局，每局都会重新抽题。
            </Text>
          </View>
        </View>
      </View>
    </View>
  )
}
