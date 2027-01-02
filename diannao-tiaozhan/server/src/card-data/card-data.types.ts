/**
 * 与 opencard/card-data/types.ts 保持同步（server 独立部署时随 CardDataModule 一起发布）。
 */

export interface InitialViewPayload {
  title: string;
  subtitle: string;
  highlight: string;
}

export interface ExpandedViewPayload {
  title: string;
  body: string;
  tags: string[];
}

export interface CardDataViews {
  initial: InitialViewPayload;
  expanded: ExpandedViewPayload;
}

export interface CardData {
  contractVersion: string;
  displayMode: string;
  views: CardDataViews;
  userState?: {
    hasExpanded?: boolean;
  };
  meta?: {
    source?: string;
  };
}

export interface NoServerCardData {
  __noServer: true;
}

export interface DyCardApiResponse {
  success: boolean;
  data: string;
}

export type QuestionGroupId = '1-2' | '3-4' | '5';

export interface QuestionItem {
  id: string;
  group: QuestionGroupId;
  difficulty: 1 | 2 | 3 | 4 | 5;
  question: string;
  options: [string, string];
  answer: 0 | 1;
  explain: string;
}

export interface QuestionGroupMeta {
  id: QuestionGroupId;
  label: string;
  count: number;
}

export interface QuestionBank {
  title: string;
  version: number;
  optionCount: 2;
  groups: QuestionGroupMeta[];
  questions: QuestionItem[];
}
