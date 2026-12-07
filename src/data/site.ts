/** 全站基础信息。站名为占位，定稿后只改这里。 */
export const site = {
  name: '野记',
  slogan: '在记录中穿行，在好奇中生活',
  /** 门厅地面上的提示语 */
  hint: '点击任意一扇门，继续你的旅程',
  description: '一个人的书房：技术、折腾与日常。',
  author: '博主',
  since: 2026,
};

export type DoorKey = 'me' | 'writing' | 'life';

export interface Door {
  key: DoorKey;
  label: string;
  href: string;
  /** 门缝透出的光色 */
  light: string;
  /** 门牌下的小字，文章数由运行时填充 */
  meta: string;
}

export const doors: Door[] = [
  { key: 'me', label: '个人', href: '/me', light: '#6E93C9', meta: '关于我' },
  { key: 'writing', label: '文章', href: '/writing', light: '#D98A45', meta: '' },
  { key: 'life', label: '生活', href: '/life', light: '#7FA886', meta: '' },
];

/** 书脊布色：由文章 type 决定 */
export const clothColor: Record<string, string> = {
  tech: '#1B2A44',
  review: '#1B2A44',
  gear: '#4A2E1C',
  essay: '#1F3A32',
  gallery: '#1F3A32',
};

/** 书脊色带 */
export const bandColor: Record<string, string> = {
  tech: '#6E93C9',
  review: '#6E93C9',
  gear: '#D98A45',
  essay: '#7FA886',
  gallery: '#7FA886',
};

/** 阅读页（纸白）栏目文字色。赭橙必须用加深版，原色对比度仅 4.09 不达 AA */
export const paperAccent: Record<string, string> = {
  tech: '#2C4A7C',
  review: '#2C4A7C',
  gear: '#9A5314',
  essay: '#4A6B4F',
  gallery: '#4A6B4F',
};

export const typeLabel: Record<string, string> = {
  tech: '技术',
  review: '复盘',
  gear: '折腾',
  essay: '随笔',
  gallery: '影像',
};