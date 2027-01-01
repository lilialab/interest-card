import { View, Text } from '@tarojs/components'
import { CustomNavSpace } from '@/components/custom-nav-space'

const RULES = [
  { label: '20 秒', desc: '倒计时内连续作答' },
  { label: '只认字色', desc: '忽略字义，点出字体颜色对应的色块' },
  { label: '连击计分', desc: '连对连加，答错清零；结果附正确率' },
]

const TITLES = [
  { range: '0–49', name: '入门 · 干扰一戳就破' },
  { range: '50–149', name: '进阶 · 干扰会晃神' },
  { range: '150–299', name: '熟练 · 抗干扰练习生' },
  { range: '300–499', name: '高手 · 人形干扰过滤器' },
  { range: '500–599', name: '大师 · 干扰免疫体' },
  { range: '≥600', name: '传说 · 干扰绝缘体' },
]

export default function Index() {
  return (
    <View className="flex min-h-screen flex-col bg-black px-6 pb-12">
      <CustomNavSpace />
      <View className="flex flex-col items-center pt-8">
        <View className="flex h-1 w-24 flex-row">
          <View className="h-1 flex-1 bg-[#FF3B5C]" />
          <View className="h-1 flex-1 bg-[#2F6BFF]" />
          <View className="h-1 flex-1 bg-[#16C784]" />
          <View className="h-1 flex-1 bg-[#FFD60A]" />
        </View>
        <Text className="mt-5 text-2xl font-bold leading-8 text-white">
          抗干扰挑战
        </Text>
        <Text className="mt-3 text-center text-lg font-semibold leading-7 text-white">
          测测你的抗干扰能力
        </Text>
        <Text className="mt-1 text-center text-sm leading-5 text-white/70">
          选出你看到的颜色
        </Text>
      </View>

      <View className="mt-10 flex flex-col items-center">
        <Text className="text-8xl font-bold leading-none text-[#2F6BFF]">红</Text>
        <View className="mt-8 flex flex-col gap-3">
          <View className="flex flex-row gap-3">
            <View className="h-16 w-16 rounded-2xl bg-[#FF3B5C]" />
            <View className="h-16 w-16 rounded-2xl bg-[#2F6BFF]" />
          </View>
          <View className="flex flex-row gap-3">
            <View className="h-16 w-16 rounded-2xl bg-[#16C784]" />
            <View className="h-16 w-16 rounded-2xl bg-[#FFD60A]" />
          </View>
        </View>
      </View>

      <View className="mt-10 w-full">
        <Text className="text-xs font-semibold text-white/50">玩法</Text>
        <View className="mt-3 border-t border-white/10">
          {RULES.map((rule) => (
            <View
              key={rule.label}
              className="flex flex-row items-center border-b border-white/10 py-3"
            >
              <Text className="w-24 shrink-0 text-sm font-semibold text-white">
                {rule.label}
              </Text>
              <Text className="flex-1 text-sm leading-5 text-white/70">
                {rule.desc}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View className="mt-8 w-full">
        <Text className="text-xs font-semibold text-white/50">抗干扰指数称号</Text>
        <View className="mt-3 border-t border-white/10">
          {TITLES.map((title) => (
            <View
              key={title.name}
              className="flex flex-row items-center justify-between border-b border-white/10 py-3"
            >
              <Text className="w-20 shrink-0 text-sm text-white/50">
                {title.range}
              </Text>
              <Text className="flex-1 text-right text-sm font-semibold text-white">
                {title.name}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View className="mt-10 flex flex-col items-center">
        <Text className="text-xs leading-5 text-white/40">
          进入卡片即可开始挑战
        </Text>
      </View>
    </View>
  )
}
