import { useState } from 'react'
import Taro, { useDidShow } from '@tarojs/taro'
import { View, Text } from '@tarojs/components'
import { Button } from '@open-dy/vibecoding-sdk-taro/ui/button'
import { CustomNavSpace } from '@/components/custom-nav-space'

type GradeTone = 'easter' | 'success' | 'neutral' | 'warning' | 'error'

type Grade = {
  key: string
  name: string
  tone: GradeTone
}

type Report = {
  targetMs: number
  elapsedMs: number
  diffMs: number
  grade: Grade
}

const TIERS = [
  { key: 'metronome', name: '传说 · 人形原子钟', range: '≤0.10' },
  { key: 'master', name: '大师 · 时间管理大师', range: '≤0.25' },
  { key: 'calibrator', name: '高手 · 稳得像开了挂', range: '≤0.50' },
  { key: 'steady', name: '入门 · 差不多先生', range: '≤1.00' },
  { key: 'vibes', name: '翻车 · 时间感知离线', range: '>1.00' },
] as const

const ELAPSED_MAX_MS = 24 * 60 * 60 * 1000

function resolveGrade(diffMs: number): Grade {
  if (Math.abs(diffMs) < 5) return { key: 'perfect', name: '硬核零误差', tone: 'easter' }
  const absMs = Math.abs(diffMs)
  if (absMs <= 100) return { key: 'metronome', name: '传说 · 人形原子钟', tone: 'success' }
  if (absMs <= 250) return { key: 'master', name: '大师 · 时间管理大师', tone: 'success' }
  if (absMs <= 500) return { key: 'calibrator', name: '高手 · 稳得像开了挂', tone: 'neutral' }
  if (absMs <= 1000) return { key: 'steady', name: '入门 · 差不多先生', tone: 'warning' }
  return { key: 'vibes', name: '翻车 · 时间感知离线', tone: 'error' }
}

function parseInteger(value: unknown): number | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isSafeInteger(parsed) ? parsed : null
}

function decodeParam(value: unknown): unknown {
  if (typeof value !== 'string') return value
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function parseReport(query: Record<string, unknown>): Report | null {
  const targetMs = parseInteger(query.targetMs)
  const elapsedMs = parseInteger(query.elapsedMs)
  const diffMs = parseInteger(query.diffMs)
  if (targetMs === null || elapsedMs === null || diffMs === null) return null
  if (targetMs < 3000 || targetMs > 6000 || targetMs % 100 !== 0) return null
  if (elapsedMs < 0 || elapsedMs > ELAPSED_MAX_MS) return null
  if (diffMs !== elapsedMs - targetMs) return null
  const grade = resolveGrade(diffMs)
  const gradeKey = decodeParam(query.grade)
  const gradeName = decodeParam(query.gradeName)
  if (gradeKey !== grade.key || gradeName !== grade.name) return null
  return { targetMs, elapsedMs, diffMs, grade }
}

function readEntryQuery(): Record<string, unknown> {
  try {
    const query = Taro.getEnterOptionsSync?.()?.query
    if (query) return query as Record<string, unknown>
  } catch (error) {
    console.warn('读取落地页入口参数失败', error)
  }
  try {
    const params = Taro.getCurrentInstance()?.router?.params
    if (params) return params as Record<string, unknown>
  } catch (error) {
    console.warn('读取页面参数失败', error)
  }
  return {}
}

function formatSeconds(ms: number) {
  return (Math.abs(ms) / 1000).toFixed(2)
}

function toneTextClass(tone: GradeTone) {
  if (tone === 'success' || tone === 'easter') return 'text-[#D8FF3E]'
  if (tone === 'warning') return 'text-[#FFB020]'
  if (tone === 'error') return 'text-[#FF6A3D]'
  return 'text-[#F4F1E8]'
}

function toneBarClass(tone: GradeTone) {
  if (tone === 'success' || tone === 'easter') return 'bg-[#D8FF3E]'
  if (tone === 'warning') return 'bg-[#FFB020]'
  if (tone === 'error') return 'bg-[#FF6A3D]'
  return 'bg-[#F4F1E8]'
}

function toneFillClass(tone: GradeTone) {
  if (tone === 'success' || tone === 'easter') return 'bg-[#D8FF3E]/35'
  if (tone === 'warning') return 'bg-[#FFB020]/35'
  if (tone === 'error') return 'bg-[#FF6A3D]/35'
  return 'bg-[#F4F1E8]/30'
}

function tierActiveClass(tone: GradeTone) {
  if (tone === 'success' || tone === 'easter') return 'border-[#D8FF3E]/70 bg-[#D8FF3E]/15'
  if (tone === 'warning') return 'border-[#FFB020]/70 bg-[#FFB020]/15'
  if (tone === 'error') return 'border-[#FF6A3D]/70 bg-[#FF6A3D]/15'
  return 'border-[#F4F1E8]/40 bg-[#F4F1E8]/10'
}

export default function Index() {
  const [report, setReport] = useState<Report | null>(() => parseReport(readEntryQuery()))
  const [actionError, setActionError] = useState(false)

  useDidShow(() => {
    setReport(parseReport(readEntryQuery()))
    setActionError(false)
  })

  function handleBackToCard() {
    setActionError(false)
    const taroRuntime = Taro as typeof Taro & {
      exitMiniProgram?: (options: {
        success?: (res: unknown) => void
        fail?: (error: unknown) => void
      }) => unknown
    }
    const exitMiniProgram = taroRuntime.exitMiniProgram
    if (typeof exitMiniProgram !== 'function') {
      setActionError(true)
      return
    }
    try {
      exitMiniProgram.call(taroRuntime, {
        success: () => {
          console.log('exitMiniProgram success')
        },
        fail: (error) => {
          console.error('exitMiniProgram fail', error)
          setActionError(true)
        },
      })
    } catch (error) {
      console.error('exitMiniProgram throw', error)
      setActionError(true)
    }
  }

  const current = report
  const isPerfect = current?.grade.key === 'perfect'
  const diffText = current ? formatSeconds(current.diffMs) : ''
  const targetText = current ? (current.targetMs / 1000).toFixed(2) : ''
  const elapsedText = current ? (current.elapsedMs / 1000).toFixed(2) : ''
  const directionLabel = current
    ? isPerfect
      ? '正好'
      : current.diffMs < 0
        ? '早了'
        : '晚了'
    : ''
  const markerPercent = current
    ? isPerfect
      ? 0
      : Math.min(Math.abs(current.diffMs), 1000) / 10
    : 0
  const deviationPercent = current
    ? isPerfect
      ? 50
      : 50 + Math.max(-1, Math.min(1, current.diffMs / 1000)) * 50
    : 50

  return (
    <View className="flex min-h-full flex-col bg-[#0A0F0B] text-[#F4F1E8]">
      <View className="relative flex flex-col">
        <View className="absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-[#D8FF3E]/10 to-transparent" />
        <CustomNavSpace />
        <View className="relative z-10 flex flex-col px-5 pt-3">
          <Text className="text-xs font-medium tracking-widest text-[#F4F1E8]/50">秒感报告</Text>
          {current ? (
            <View className="mt-2 flex flex-col items-start gap-2">
              <View className="flex flex-row items-center gap-2.5">
                <View
                  className={`h-7 w-1 rounded-full ${toneBarClass(current.grade.tone)}`}
                />
                <Text
                  className={`font-brand text-3xl font-semibold leading-tight ${toneTextClass(current.grade.tone)}`}
                >
                  {current.grade.name}
                </Text>
              </View>
              {isPerfect ? (
                <Text className="font-brand text-sm font-medium leading-5 text-[#F4F1E8]/80">
                  硬件与软件的双重不可能
                </Text>
              ) : null}
              <View className="flex flex-row items-center gap-1">
                <Text className="text-sm text-[#F4F1E8]/60">本轮偏差</Text>
                <Text className="font-numeric text-lg font-semibold leading-none text-[#F4F1E8]">
                  {diffText}
                </Text>
                <Text className="text-sm text-[#F4F1E8]/60">秒</Text>
              </View>
            </View>
          ) : (
            <View className="mt-4 flex flex-col items-start gap-2">
              <Text className="font-brand text-3xl font-semibold text-[#F4F1E8]">秒感</Text>
              <Text className="text-base leading-7 text-[#F4F1E8]/70">还没收到这一局的成绩</Text>
            </View>
          )}
        </View>
      </View>

      {current ? (
        <View className="relative z-10 flex flex-1 flex-col px-5 pb-10">
          <View className="mt-8 flex flex-col">
            <View className="flex flex-row items-end gap-2">
              <Text
                className={`font-numeric text-3xl font-bold leading-none ${toneTextClass(current.grade.tone)}`}
              >
                {directionLabel}
              </Text>
              <Text className="font-numeric text-6xl font-bold leading-none text-[#F4F1E8]">
                {diffText}
              </Text>
              <Text className="mb-1 text-base leading-none text-[#F4F1E8]/60">秒</Text>
            </View>

            <View className="mt-8 flex flex-col">
              <View className="flex flex-row items-center justify-between">
                <Text className="text-xs text-[#F4F1E8]/50">段位标尺 · 秒</Text>
                <View className="flex flex-row items-center gap-1">
                  <Text className="text-xs text-[#F4F1E8]/50">本局</Text>
                  <Text className="font-numeric text-sm font-semibold text-[#F4F1E8]">
                    {diffText}
                  </Text>
                  <Text className="text-xs text-[#F4F1E8]/50">秒</Text>
                </View>
              </View>
              <View className="relative mx-1 mt-3 h-2">
                <View className="absolute inset-x-0 top-0 h-2 rounded-full bg-[#F4F1E8]/10" />
                <View
                  className={`absolute left-0 top-0 h-2 rounded-full ${toneFillClass(current.grade.tone)}`}
                  style={{ width: `${markerPercent}%` }}
                />
                <View
                  className={`absolute top-1/2 h-4 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full ${toneBarClass(current.grade.tone)}`}
                  style={{ left: `${markerPercent}%` }}
                />
              </View>
              <View className="mt-3 flex flex-row gap-1">
                {TIERS.map((tier) => {
                  const active = current.grade.key === tier.key
                  return (
                    <View
                      key={tier.key}
                      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg border px-1 py-2 ${
                        active
                          ? tierActiveClass(current.grade.tone)
                          : 'border-[#F4F1E8]/10 bg-[#F4F1E8]/5'
                      }`}
                    >
                      <Text
                        className={`text-center text-xs font-medium leading-tight ${
                          active ? toneTextClass(current.grade.tone) : 'text-[#F4F1E8]/55'
                        }`}
                      >
                        {tier.name}
                      </Text>
                      <Text
                        className={`font-numeric text-xs leading-none ${
                          active ? toneTextClass(current.grade.tone) : 'text-[#F4F1E8]/35'
                        }`}
                      >
                        {tier.range}
                      </Text>
                    </View>
                  )
                })}
              </View>
            </View>
          </View>

          <View className="mt-8 border-t border-[#F4F1E8]/10 pt-5">
            <View className="flex flex-row items-center justify-between">
              <Text className="text-xs text-[#F4F1E8]/50">本局读数</Text>
              <Text
                className={`font-brand text-sm font-semibold ${toneTextClass(current.grade.tone)}`}
              >
                {directionLabel}
              </Text>
            </View>
            <View className="mt-4 flex flex-row items-end justify-between">
              {isPerfect ? null : (
                <View className="flex flex-col items-start gap-1">
                  <Text className="text-xs text-[#F4F1E8]/50">目标</Text>
                  <View className="flex flex-row items-baseline gap-1">
                    <Text className="font-numeric text-2xl font-semibold leading-none text-[#F4F1E8]">
                      {targetText}
                    </Text>
                    <Text className="text-xs text-[#F4F1E8]/50">s</Text>
                  </View>
                </View>
              )}
              {isPerfect ? null : (
                <View className="flex flex-col items-start gap-1">
                  <Text className="text-xs text-[#F4F1E8]/50">实测</Text>
                  <View className="flex flex-row items-baseline gap-1">
                    <Text className="font-numeric text-2xl font-semibold leading-none text-[#F4F1E8]">
                      {elapsedText}
                    </Text>
                    <Text className="text-xs text-[#F4F1E8]/50">s</Text>
                  </View>
                </View>
              )}
              <View className="flex flex-col items-start gap-1">
                <Text className="text-xs text-[#F4F1E8]/50">偏差</Text>
                <View className="flex flex-row items-baseline gap-1">
                  <Text className="font-numeric text-2xl font-semibold leading-none text-[#F4F1E8]">
                    {diffText}
                  </Text>
                  <Text className="text-xs text-[#F4F1E8]/50">s</Text>
                </View>
              </View>
            </View>
            <View className="relative mt-5 h-5">
              <View className="absolute inset-x-0 top-1/2 h-px bg-[#F4F1E8]/15" />
              <View className="absolute left-1/2 top-1/2 h-3 w-px -translate-x-1/2 -translate-y-1/2 bg-[#F4F1E8]/30" />
              <View
                className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ${toneBarClass(current.grade.tone)}`}
                style={{ left: `${deviationPercent}%` }}
              />
            </View>
            <View className="mt-1 flex flex-row items-center justify-between">
              <Text className="text-xs text-[#F4F1E8]/40">早了</Text>
              <Text className="text-xs text-[#F4F1E8]/40">晚了</Text>
            </View>
          </View>

          <View className="mt-7 border-t border-[#F4F1E8]/10 pt-5">
            <Text className="text-sm leading-6 text-[#F4F1E8]/60">
              不看表估时长，圆盘脉冲不代表真实秒数；一局只估一次。偏差越小，说明你对时间的直觉越准。
            </Text>
          </View>

          <View className="mt-8 flex flex-col items-center gap-3">
            <Button
              className="h-12 w-4/5 rounded-xl border-0 bg-[#D8FF3E] px-6 text-base font-bold text-[#0A0F0B]"
              onClick={handleBackToCard}
            >
              再来一局
            </Button>
            {actionError ? (
              <Text className="text-center text-xs text-[#FF6A3D]">
                未能自动返回，请点左上角返回卡片
              </Text>
            ) : null}
          </View>
        </View>
      ) : (
        <View className="relative z-10 flex flex-1 flex-col px-5 pb-10 pt-8">
          <Text className="text-sm leading-6 text-[#F4F1E8]/60">
            不看表估时长，圆盘脉冲不代表真实秒数；一局只估一次。
          </Text>
          <Text className="mt-3 text-sm leading-6 text-[#F4F1E8]/45">
            回卡片完成一局后，从卡片结果页点“查看秒感报告”即可看到本局偏差、段位和读数。
          </Text>
          <View className="mt-8 flex flex-col items-center gap-3">
            <Button
              className="h-12 w-4/5 rounded-xl border-0 bg-[#D8FF3E] px-6 text-base font-bold text-[#0A0F0B]"
              onClick={handleBackToCard}
            >
              回卡片测一次
            </Button>
            {actionError ? (
              <Text className="text-center text-xs text-[#FF6A3D]">
                未能自动返回，请点左上角返回卡片
              </Text>
            ) : null}
          </View>
        </View>
      )}
    </View>
  )
}
