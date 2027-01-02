export interface MbtiTypeProfile {
  code: string;
  name: string;
  tagline: string;
  catalogNo: string;
}

const TYPE_ENTRIES: Array<Omit<MbtiTypeProfile, "catalogNo">> = [
  {
    code: "ENFJ",
    name: "主人公",
    tagline: "天生的引路人，在人群里点亮他人的可能。",
  },
  {
    code: "ENFP",
    name: "竞选者",
    tagline: "热情像火种，总能从寻常日子里发现新大陆。",
  },
  {
    code: "ENTJ",
    name: "指挥官",
    tagline: "看见目标就铺好路径，把想法推进成结果。",
  },
  {
    code: "ENTP",
    name: "辩论家",
    tagline: "大脑里住着一百个假设，享受把问题换个角度。",
  },
  {
    code: "ESFJ",
    name: "执政官",
    tagline: "在意每个人的感受，让关系在照料中变得稳固。",
  },
  {
    code: "ESFP",
    name: "表演者",
    tagline: "活在当下的舞台中央，把快乐传染给身边人。",
  },
  {
    code: "ESTJ",
    name: "总经理",
    tagline: "判断果断、责任在肩，擅长把混乱整理成章法。",
  },
  {
    code: "ESTP",
    name: "企业家",
    tagline: "反应快、行动派，在变化里总能找到突破口。",
  },
  {
    code: "INFJ",
    name: "提倡者",
    tagline: "在安静处洞察人心，把理想悄悄种进现实。",
  },
  {
    code: "INFP",
    name: "调停者",
    tagline: "心里住着一座花园，也愿意为真诚绕远路。",
  },
  {
    code: "INTJ",
    name: "建筑师",
    tagline: "先想清楚整张蓝图，再让世界按逻辑落位。",
  },
  {
    code: "INTP",
    name: "逻辑学家",
    tagline: "对世界的运行方式，永远保有拆开看看的好奇。",
  },
  {
    code: "ISFJ",
    name: "守卫者",
    tagline: "记得所有人的偏好，用可靠与体贴守住日常。",
  },
  {
    code: "ISFP",
    name: "探险家",
    tagline: "不急着定义自己，让感受和美感带路。",
  },
  {
    code: "ISTJ",
    name: "物流师",
    tagline: "把秩序当成承诺，一步一脚印把事情做扎实。",
  },
  {
    code: "ISTP",
    name: "鉴赏家",
    tagline: "话不多，动手时却能把复杂问题拆得干净。",
  },
];

export const MBTI_TYPES: MbtiTypeProfile[] = TYPE_ENTRIES.map(
  (entry, index) => ({
    ...entry,
    catalogNo: `NO. 16-${String(index + 1).padStart(2, "0")}`,
  }),
);

export const MBTI_TYPE_MAP: Record<string, MbtiTypeProfile> =
  MBTI_TYPES.reduce<Record<string, MbtiTypeProfile>>((map, profile) => {
    map[profile.code] = profile;
    return map;
  }, {});
