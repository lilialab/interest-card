import { useState } from 'react'
import { View, Text } from '@tarojs/components'
import { useLoad } from '@tarojs/taro'
import { CustomNavSpace } from '@/components/custom-nav-space'

const COLORS = {
  background: '#121318',
  surface: '#1B1E26',
  border: 'rgba(247,243,234,0.14)',
  line: 'rgba(247,243,234,0.14)',
  primary: '#F7F3EA',
  secondary: 'rgba(247,243,234,0.76)',
  tertiary: 'rgba(247,243,234,0.56)',
  accent: '#F2FF5A',
}

const DEMO_ODD_INDEX = 9
const DEMO_CELLS = Array.from({ length: 16 }, (_, index) => index === DEMO_ODD_INDEX)

const RULES = [
  {
    no: '01',
    title: '找出异色块',
    desc: '16 块里有 1 块颜色不同，点击它。',
  },
  {
    no: '02',
    title: '逐关变难',
    desc: '每过一关随机换色，异色块色差会更小。',
  },
  {
    no: '03',
    title: '一次定胜负',
    desc: '点错任意一块，本局立即结束，没有倒计时。',
  },
]

function parseResultLevel(options: unknown): number | null {
  if (typeof options !== 'object' || options === null) return null
  const record = options as Record<string, unknown>
  if (record.finished !== '1') return null
  const rawLevel = record.level
  if (typeof rawLevel !== 'string' || !/^\d+$/.test(rawLevel)) return null
  const level = Number(rawLevel)
  if (!Number.isSafeInteger(level) || level < 1) return null
  return level
}

export default function Index() {
  const [resultLevel, setResultLevel] = useState<number | null>(null)

  useLoad((options) => {
    setResultLevel(parseResultLevel(options))
  })

  return (
    <View className="flex min-h-screen flex-col" style={{ backgroundColor: COLORS.background }}>
      <CustomNavSpace />
      <View className="flex flex-col px-6 pb-10">
        <View className="flex flex-col pt-4">
          <Text
            className="block text-xs font-medium leading-5"
            style={{ color: COLORS.accent, letterSpacing: '0.08em' }}
          >
            色准挑战 · 单命色感测试
          </Text>
          <Text
            className="mt-3 block text-2xl font-semibold leading-9"
            style={{ color: COLORS.primary }}
          >
            找出 16 块里唯一不同的颜色
          </Text>
          <Text
            className="mt-3 block text-sm leading-5"
            style={{ color: COLORS.secondary }}
          >
            4 × 4 色块，每过一关色差更小；点错一次，本局立即结束。
          </Text>
        </View>

        {resultLevel !== null ? (
          <View
            className="mt-6 flex flex-col rounded-2xl px-5 py-5"
            style={{
              backgroundColor: COLORS.surface,
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: COLORS.border,
            }}
          >
            <Text className="block text-xs leading-5" style={{ color: COLORS.tertiary }}>
              到达关卡
            </Text>
            <Text
              className="mt-2 block text-4xl font-bold leading-10"
              style={{
                color: COLORS.primary,
                fontFamily: '"DIN Alternate", "PingFang SC", sans-serif',
              }}
            >
              第 {resultLevel} 关
            </Text>
            <Text className="mt-2 block text-xs leading-5" style={{ color: COLORS.tertiary }}>
              来自卡面本局结果
            </Text>
          </View>
        ) : (
          <View className="mt-6 flex flex-col">
            <View
              className="w-full self-center"
              style={{
                maxWidth: '280px',
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '8px',
              }}
            >
              {DEMO_CELLS.map((isOdd, index) => (
                <View
                  key={index}
                  style={{
                    aspectRatio: '1',
                    borderRadius: '8px',
                    backgroundColor: '#1FB89F',
                    opacity: isOdd ? 0.72 : 1,
                  }}
                />
              ))}
            </View>
            <Text
              className="mt-3 block text-center text-xs leading-5"
              style={{ color: COLORS.tertiary }}
            >
              玩法示意 · 每关换色
            </Text>
          </View>
        )}

        <View
          className="mt-8 flex flex-col"
          style={{
            borderTopWidth: '1px',
            borderTopStyle: 'solid',
            borderTopColor: COLORS.line,
            paddingTop: '24px',
          }}
        >
          <Text className="block text-base font-medium leading-6" style={{ color: COLORS.primary }}>
            怎么玩
          </Text>
          <View className="mt-4 flex flex-col gap-4">
            {RULES.map((rule) => (
              <View key={rule.no} className="flex flex-row items-start">
                <Text
                  className="block w-8 shrink-0 text-xs font-medium leading-5"
                  style={{
                    color: COLORS.accent,
                    fontFamily: '"DIN Alternate", "PingFang SC", sans-serif',
                  }}
                >
                  {rule.no}
                </Text>
                <View className="flex flex-1 flex-col">
                  <Text
                    className="block text-sm font-medium leading-5"
                    style={{ color: COLORS.primary }}
                  >
                    {rule.title}
                  </Text>
                  <Text
                    className="mt-1 block text-sm leading-5"
                    style={{ color: COLORS.secondary }}
                  >
                    {rule.desc}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View
          className="mt-8 flex flex-col"
          style={{
            borderTopWidth: '1px',
            borderTopStyle: 'solid',
            borderTopColor: COLORS.line,
            paddingTop: '24px',
          }}
        >
          <Text className="block text-base font-medium leading-6" style={{ color: COLORS.primary }}>
            关卡说明
          </Text>
          <Text className="mt-4 block text-sm leading-5" style={{ color: COLORS.secondary }}>
            每关随机换色，顶部显示当前第 N 关；每过一关，异色块与正常色块的色差会继续缩小。
          </Text>
          <Text className="mt-2 block text-sm leading-5" style={{ color: COLORS.secondary }}>
            点错任意一块立即结束，本局到达关卡会保留在结果中；再来一局从第 1 关重新开始。
          </Text>
        </View>

        <View
          className="mt-10 flex flex-col"
          style={{
            borderTopWidth: '1px',
            borderTopStyle: 'solid',
            borderTopColor: COLORS.line,
            paddingTop: '24px',
          }}
        >
          <Text className="block text-sm leading-5" style={{ color: COLORS.tertiary }}>
            别急，先看颜色，再动手。
          </Text>
        </View>
      </View>
    </View>
  )
}
