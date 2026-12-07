/** 履历墙数据。改这里即可，不用碰组件。 */
export const profile = {
  name: '蔡依航',
  role: '珠海城市职业技术学校 · 在读',
  /** 照片：640×640 方图，源图在 未上传/个人/个人照片/头像/IMG_0126.JPG；留空显示姓氏印章位 */
  photo: '/images/me/portrait.webp',
  intro: [
    '蔡依航，在读学生，珠海城市职业技术学校。',
    '课余写代码、折腾硬件，也拍点照片。',
    '这里是我的书房：技术、折腾和日常，各占一间。',
  ],
  /** 标签纸片 */
  tags: ['技术', '折腾', '随笔', '影像'],
  timeline: [
    { year: '在读', title: '珠海城市职业技术学校', note: '目前就读' },
    { year: '2026', title: '建了这座书房', note: '把写的东西装成书' },
  ],
  /** TODO 技术栈，填了会在信纸下方多出一排标签 */
  skills: [] as string[],
  /** TODO 装备清单 */
  gear: [] as { name: string; note: string }[],
  /** 生活痕迹：img 留空时显示「照片位」 */
  traces: [
    { img: '', caption: '海边' },
    { img: '', caption: '桌面' },
  ] as { img: string; caption: string }[],
  /** 微信号，可公开 */
  wechat: 'yeji2026_',
  /** TODO 邮箱，value 留空时显示「待补」 */
  otherContacts: [
    { label: '邮箱', value: '' },
  ],
};
