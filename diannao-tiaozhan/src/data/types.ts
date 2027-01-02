export type QuestionGroupId = '1-2' | '3-4' | '5'

export interface QuestionItem {
  id: string
  group: QuestionGroupId
  difficulty: 1 | 2 | 3 | 4 | 5
  question: string
  options: [string, string]
  answer: 0 | 1
  explain: string
}

export interface QuestionGroupMeta {
  id: QuestionGroupId
  label: string
  count: number
}

export interface QuestionBank {
  title: string
  version: number
  optionCount: 2
  groups: QuestionGroupMeta[]
  questions: QuestionItem[]
}
