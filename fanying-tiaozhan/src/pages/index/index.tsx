import { useMemo } from 'react'
import { ScrollView, Text, View } from '@tarojs/components'
import { useRouter } from '@tarojs/taro'
import { CustomNavSpace } from '@/components/custom-nav-space'
import {
  REACTION_AGE_ROWS,
  evaluateReaction,
  findNearestAgeRow,
  parseReactionMs,
} from '@/lib/reaction-norm'
import './index.css'

const ACCURATE_TIPS = [
  '专注盯着屏幕，手指提前放好，但别在变绿前按下。',
  '每次用同一根手指、同一姿势，结果才稳定。',
  '单次成绩有偶然性，多测几次取平均更准。',
]

export default function Index() {
  const router = useRouter()
  const ms = parseReactionMs(router.params?.ms)
  const result = useMemo(() => (ms === null ? null : evaluateReaction(ms)), [ms])
  const highlightAge = result ? findNearestAgeRow(result.ageKey).age : null

  return (
    <ScrollView scrollY className='home-page'>
      <CustomNavSpace />
      <View className='landing-content'>
        <View className='landing-intro'>
          <Text className='landing-title'>反应速度挑战</Text>
          <Text className='landing-desc'>
            屏幕变绿的一瞬间点下去，看看你的反应速度相当于几岁。
          </Text>
        </View>

        {result ? (
          <View className='landing-result'>
            <Text className='landing-result-caption'>你刚才的反应时间</Text>
            <View className='landing-result-metric'>
              <Text className='landing-result-number'>{`${result.ms}`}</Text>
              <Text className='landing-result-unit'>毫秒</Text>
            </View>
            <Text className='landing-result-age'>{result.ageText}</Text>
            <Text className='landing-result-tier'>
              {`${result.tierLabel} · ${result.tierComment}`}
            </Text>
          </View>
        ) : (
          <View className='landing-hint'>
            <Text className='landing-hint-text'>
              回到兴趣卡测一次，再点「查看反应年龄」，成绩会自动带到这里。
            </Text>
          </View>
        )}

        <View className='landing-section'>
          <Text className='landing-section-title'>反应时年龄对照</Text>
          <Text className='landing-section-subtitle'>常见简单视觉反应时的粗略平均值</Text>
          <View className='age-list'>
            {REACTION_AGE_ROWS.map((row) => {
              const isHighlight = highlightAge === row.age
              const rowClass = isHighlight ? 'age-row age-row-highlight' : 'age-row'
              const labelClass = isHighlight ? 'age-label age-label-highlight' : 'age-label'
              return (
                <View key={row.age} className={rowClass}>
                  <Text className={labelClass}>{`${row.age} 岁`}</Text>
                  <View className='age-bar-track'>
                    <View
                      className='age-bar-fill'
                      style={{ width: `${row.barWidth}%` }}
                    />
                  </View>
                  <Text className='age-ms'>{`${row.ms} 毫秒`}</Text>
                </View>
              )
            })}
          </View>
        </View>

        <View className='landing-section'>
          <Text className='landing-section-title'>怎么测才准</Text>
          <View className='tip-list'>
            {ACCURATE_TIPS.map((tip, index) => (
              <View key={tip} className='tip-row'>
                <View className='tip-index'>
                  <Text className='tip-index-text'>{`${index + 1}`}</Text>
                </View>
                <Text className='tip-text'>{tip}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className='landing-section'>
          <Text className='landing-section-title'>为什么用绿色</Text>
          <Text className='landing-paragraph'>
            「绿灯 = 通行」是最短的认知路径，大脑不用再判断该不该动。变绿时整块屏幕铺满高亮绿色，亮度突变加上大面积色块，比单纯换一个颜色更容易被眼睛第一时间捕捉。
          </Text>
        </View>

        <Text className='landing-footnote'>
          年龄对照为常见简单视觉反应时研究的简化估算，仅供娱乐参考。
        </Text>
      </View>
    </ScrollView>
  )
}
