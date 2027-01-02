import { useState } from 'react'
import Taro, { useDidShow, useShareAppMessage } from '@tarojs/taro'
import { View, Text } from '@tarojs/components'
import { Button } from '@open-dy/vibecoding-sdk-taro/ui/button'
import { CustomNavSpace } from '@/components/custom-nav-space'
import {
  AXIS_KEYS,
  DIMENSIONS,
  MBTI_TYPES,
  MBTI_TYPE_MAP,
  type AxisKey
} from '@/data/mbti'
import { readResultState, type ResultState } from '@/lib/mbti-result'

type ArchiveView =
  | { status: 'loading' }
  | { status: 'ready'; result: ResultState }
  | { status: 'empty' }
  | { status: 'error'; message: string }

const AXIS_BG_CLASSES: Record<AxisKey, string> = {
  EI: 'bg-[#B4441F]',
  SN: 'bg-[#8A6418]',
  TF: 'bg-[#1F7A63]',
  JP: 'bg-[#4C5FC4]'
}

const AXIS_TEXT_CLASSES: Record<AxisKey, string> = {
  EI: 'text-[#B4441F]',
  SN: 'text-[#8A6418]',
  TF: 'text-[#1F7A63]',
  JP: 'text-[#4C5FC4]'
}

const TYPE_READING_SECTIONS = [
  { key: 'traits', title: '核心特质' },
  { key: 'strengths', title: '优势与闪光点' },
  { key: 'watchouts', title: '需要留意' }
] as const

export default function Index() {
  const [view, setView] = useState<ArchiveView>({ status: 'loading' })
  const [canGoBack, setCanGoBack] = useState(false)

  const loadResult = () => {
    try {
      const result = readResultState()
      setView(result ? { status: 'ready', result } : { status: 'empty' })
    } catch (error) {
      console.warn('[mbti] 典藏档案加载失败', error)
      setView({
        status: 'error',
        message: error instanceof Error && error.message ? error.message : '档案读取失败'
      })
    }
  }

  const hasPreviousPage = () => {
    try {
      return Taro.getCurrentPages().length > 1
    } catch (error) {
      console.warn('[mbti] 读取页面栈失败', error)
      return false
    }
  }

  useDidShow(() => {
    loadResult()
    setCanGoBack(hasPreviousPage())
  })

  useShareAppMessage(() => ({
    path: '/pages/index/index'
  }))

  const handleRetry = () => {
    setView({ status: 'loading' })
    loadResult()
  }

  const handleBack = () => {
    Taro.navigateBack({
      fail: (error) => {
        console.warn('[mbti] 返回上一页失败', error)
      }
    })
  }

  const renderReady = (result: ResultState) => {
    const profile = MBTI_TYPE_MAP[result.typeCode]
    if (!profile) return null

    const sectionItems = {
      traits: profile.traits,
      strengths: profile.strengths,
      watchouts: profile.watchouts
    }

    return (
      <View className="flex flex-col">
        <View className="flex flex-col pt-5">
          <View className="flex flex-row items-center gap-1">
            {profile.code.split('').map((letter, index) => {
              const axisKey = AXIS_KEYS[index] ?? 'EI'
              return (
                <Text
                  key={`${letter}-${index}`}
                  className={`block font-brand text-5xl font-semibold leading-none ${AXIS_TEXT_CLASSES[axisKey]}`}
                >
                  {letter}
                </Text>
              )
            })}
          </View>
          <Text className="mt-3 block font-brand text-3xl font-semibold text-[#1A1D26]">
            {profile.name}
          </Text>
          <Text className="mt-2 block text-base leading-6 text-[#5D6170]">
            {profile.tagline}
          </Text>
          <Text className="mt-2 block font-numeric text-xs tracking-widest text-[#9C7C3D]">
            {`典藏编号 ${profile.catalogNo}`}
          </Text>
          <View className="mt-5 h-px w-full bg-[#C9B998]" />
        </View>

        <View className="mt-6 flex flex-col">
          <Text className="block text-xs font-medium tracking-widest text-[#9C7C3D]">
            四维读数
          </Text>
          <View className="mt-4 flex flex-col gap-4">
            {DIMENSIONS.map((dimension) => {
              const leftPercent = result.readings[dimension.key]
              const rightPercent = 100 - leftPercent
              return (
                <View className="flex flex-col gap-2" key={dimension.key}>
                  <View className="flex flex-row items-center justify-between">
                    <View className="flex flex-row items-center gap-2">
                      <View
                        className={`h-2 w-2 rounded-full ${AXIS_BG_CLASSES[dimension.key]}`}
                      />
                      <Text className="block text-sm text-[#5D6170]">
                        {`${dimension.label} · ${dimension.leftPole} / ${dimension.rightPole}`}
                      </Text>
                    </View>
                    <View className="flex flex-row items-center gap-2">
                      <Text className="block font-numeric text-base font-medium text-[#1A1D26]">
                        {`${dimension.leftPole} ${leftPercent}%`}
                      </Text>
                      <Text className="block font-numeric text-base text-[#5D6170]">
                        {`${dimension.rightPole} ${rightPercent}%`}
                      </Text>
                    </View>
                  </View>
                  <View className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2D7C2]">
                    <View
                      className={`h-full rounded-full ${AXIS_BG_CLASSES[dimension.key]}`}
                      style={{ width: `${leftPercent}%` }}
                    />
                  </View>
                </View>
              )
            })}
          </View>
        </View>

        <View className="mt-9 flex flex-col">
          <Text className="block text-xs font-medium tracking-widest text-[#9C7C3D]">
            你的类型解读
          </Text>
          <Text className="mt-2 block font-brand text-xl font-semibold text-[#1A1D26]">
            类型档案
          </Text>
          {TYPE_READING_SECTIONS.map((section) => (
            <View className="mt-5 flex flex-col" key={section.key}>
              <Text className="block text-sm font-semibold text-[#1A1D26]">
                {section.title}
              </Text>
              <View className="mt-2 flex flex-col gap-2">
                {sectionItems[section.key].map((item) => (
                  <View className="flex flex-row items-start gap-2" key={item}>
                    <View className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-[#9C7C3D]" />
                    <Text className="block flex-1 text-sm leading-6 text-[#5D6170]">
                      {item}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>

        <View className="mt-9 flex flex-col">
          <Text className="block text-xs font-medium tracking-widest text-[#9C7C3D]">
            典藏总目
          </Text>
          <Text className="mt-2 block font-brand text-xl font-semibold text-[#1A1D26]">
            十六型典藏索引
          </Text>
          <View className="mt-4 grid grid-cols-4 gap-3">
            {MBTI_TYPES.map((typeProfile) => {
              const isCurrent = typeProfile.code === profile.code
              return (
                <View
                  key={typeProfile.code}
                  className={`relative flex h-[5.5rem] flex-col items-center justify-center rounded-lg border ${
                    isCurrent
                      ? 'border-[#9C7C3D] bg-[#EFE6D3]'
                      : 'border-[#C9B998] bg-transparent'
                  }`}
                >
                  {isCurrent ? (
                    <Text className="absolute right-1 top-1 block rounded bg-[#9C7C3D] px-1 text-xs leading-4 text-[#F3EDE1]">
                      你的
                    </Text>
                  ) : null}
                  <View className="flex flex-row items-center gap-0.5">
                    {typeProfile.code.split('').map((letter, index) => {
                      const axisKey = AXIS_KEYS[index] ?? 'EI'
                      return (
                        <Text
                          key={`${typeProfile.code}-${letter}-${index}`}
                          className={`block font-brand text-xs font-semibold ${AXIS_TEXT_CLASSES[axisKey]}`}
                        >
                          {letter}
                        </Text>
                      )
                    })}
                  </View>
                  <Text className="mt-1 block text-xs text-[#1A1D26]">
                    {typeProfile.name}
                  </Text>
                </View>
              )
            })}
          </View>
        </View>

        <View className="mt-9 flex flex-col">
          <Text className="block text-xs font-medium tracking-widest text-[#9C7C3D]">
            维度注解
          </Text>
          <Text className="mt-2 block font-brand text-xl font-semibold text-[#1A1D26]">
            四维说明
          </Text>
          <View className="mt-4 flex flex-col gap-4">
            {DIMENSIONS.map((dimension) => (
              <View className="flex flex-row items-start gap-3" key={dimension.key}>
                <View
                  className={`mt-1 h-2 w-2 shrink-0 rounded-sm ${AXIS_BG_CLASSES[dimension.key]}`}
                />
                <View className="flex flex-1 flex-col">
                  <Text className="block text-sm font-semibold text-[#1A1D26]">
                    {`${dimension.label} · ${dimension.leftPole} / ${dimension.rightPole}`}
                  </Text>
                  <Text className="mt-1 block text-sm leading-6 text-[#5D6170]">
                    {dimension.description}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View className="mt-10 border-t border-[#C9B998] pt-5">
          <Text className="block text-xs leading-5 text-[#5D6170]">
            本测试基于公开 MBTI 风格题库改写，非官方 MBTI 测评；结果仅供娱乐与自我探索参考，不构成心理诊断或专业建议。
          </Text>
        </View>
      </View>
    )
  }

  return (
    <View className="flex min-h-screen w-full flex-col overflow-x-hidden bg-[#F3EDE1]">
      <CustomNavSpace />
      <View className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-12">
        <Text className="block pt-4 text-xs font-medium tracking-widest text-[#9C7C3D]">
          MBTI 人格测试 典藏版 / 人格图鉴
        </Text>

        {view.status === 'loading' && (
          <View className="flex flex-1 flex-col items-center justify-center py-24">
            <Text className="block text-sm text-[#5D6170]">
              正在展开你的典藏档案…
            </Text>
          </View>
        )}

        {view.status === 'empty' && (
          <View className="flex flex-1 flex-col items-start py-16">
            <Text className="block font-brand text-xl font-semibold text-[#1A1D26]">
              还没有展开的档案
            </Text>
            <Text className="mt-3 block text-sm leading-6 text-[#5D6170]">
              回到卡面完成 93 道题后，这里会接着展示你的四维档案、类型解读与十六型典藏索引。
            </Text>
            {canGoBack ? (
              <Button
                className="mt-8 h-11 w-full rounded-full border border-[#9C7C3D] bg-transparent text-sm font-medium text-[#1A1D26]"
                onClick={handleBack}
              >
                返回上一页
              </Button>
            ) : null}
          </View>
        )}

        {view.status === 'error' && (
          <View className="flex flex-1 flex-col items-center justify-center py-20">
            <Text className="block font-brand text-xl font-semibold text-[#1A1D26]">
              档案暂时没有展开
            </Text>
            <Text className="mt-2 block text-sm leading-6 text-[#5D6170]">
              {view.message}
            </Text>
            <Button
              className="mt-8 h-11 w-full rounded-full border border-[#9C7C3D] bg-transparent text-sm font-medium text-[#1A1D26]"
              onClick={handleRetry}
            >
              重新展开
            </Button>
          </View>
        )}

        {view.status === 'ready' && renderReady(view.result)}
      </View>
    </View>
  )
}
