import Taro from '@tarojs/taro'
import { AXIS_KEYS, MBTI_TYPE_MAP, type AxisKey } from '@/data/mbti'

const STORAGE_KEY = 'mbti_diancang_result_v1'
const PERCENT_PATTERN = /^\d{1,3}$/
const TIMESTAMP_PATTERN = /^\d+$/

export interface ResultState {
  typeCode: string
  readings: Record<AxisKey, number>
  updatedAt: number
}

function parseIncoming(query: Record<string, unknown>): ResultState | null {
  const rawType = query.type
  if (typeof rawType !== 'string' || !rawType) return null
  const typeCode = rawType.toUpperCase()
  if (!MBTI_TYPE_MAP[typeCode]) return null

  const readings = {} as Record<AxisKey, number>
  for (const key of AXIS_KEYS) {
    const raw = query[key.toLowerCase()]
    if (typeof raw !== 'string' || !PERCENT_PATTERN.test(raw)) return null
    const value = Number(raw)
    if (!Number.isInteger(value) || value < 0 || value > 100) return null
    readings[key] = value
  }

  const rawTimestamp = query.t
  if (typeof rawTimestamp !== 'string' || !TIMESTAMP_PATTERN.test(rawTimestamp)) {
    return null
  }
  const updatedAt = Number(rawTimestamp)
  if (!Number.isSafeInteger(updatedAt) || updatedAt <= 0) return null

  return { typeCode, readings, updatedAt }
}

function isStoredResult(value: unknown): value is ResultState {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<ResultState>
  if (typeof candidate.typeCode !== 'string' || !MBTI_TYPE_MAP[candidate.typeCode]) {
    return false
  }
  if (
    typeof candidate.updatedAt !== 'number' ||
    !Number.isSafeInteger(candidate.updatedAt) ||
    candidate.updatedAt <= 0
  ) {
    return false
  }
  if (!candidate.readings || typeof candidate.readings !== 'object') return false
  const readings = candidate.readings as Record<string, unknown>
  return AXIS_KEYS.every((key) => {
    const value = readings[key]
    return (
      typeof value === 'number' &&
      Number.isInteger(value) &&
      value >= 0 &&
      value <= 100
    )
  })
}

function loadSavedResult(): ResultState | null {
  try {
    const stored: unknown = Taro.getStorageSync(STORAGE_KEY)
    return isStoredResult(stored) ? stored : null
  } catch (error) {
    console.warn('[mbti] 鉴定结果读取失败', error)
    return null
  }
}

function saveResult(state: ResultState) {
  try {
    Taro.setStorageSync(STORAGE_KEY, state)
  } catch (error) {
    console.warn('[mbti] 鉴定结果保存失败', error)
  }
}

function readIncomingResult(): ResultState | null {
  try {
    const options = Taro.getEnterOptionsSync()
    const query = (options?.query ?? {}) as Record<string, unknown>
    return parseIncoming(query)
  } catch (error) {
    console.warn('[mbti] 进入参数读取失败', error)
    return null
  }
}

export function readResultState(): ResultState | null {
  const saved = loadSavedResult()
  const incoming = readIncomingResult()
  if (incoming && (!saved || incoming.updatedAt > saved.updatedAt)) {
    saveResult(incoming)
    return incoming
  }
  return saved
}
