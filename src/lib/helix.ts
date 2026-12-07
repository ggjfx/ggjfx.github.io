/** 螺旋书阵。
 *  每本书是一张写实的书封照片（透明底），书阵的位置用一台「略俯视的相机」投影出来：
 *  先把书放在一个绕竖轴的螺旋上，再把整个螺旋向后倒 TILT 度，最后做透视除法。
 *  效果等同参考图里从斜上方看一圈盘旋上升的书。所有长度以书高 h 为单位。 */

export interface HelixConfig {
  /** 相邻两本书在环上相差的角度 */
  angleStep: number;
}

export function helixConfig(n: number): HelixConfig {
  // 书少时角步进放大，但不超过 120°，否则两本书会一前一后完全重叠
  const step = Math.round(360 / Math.max(1, n));
  return { angleStep: Math.min(120, step) };
}

const TILT = (26 * Math.PI) / 180; // 相机俯角
const FOCAL = 2.5; // 焦距，越小透视越强
const RADIUS = 0.62; // 螺旋半径
const RISE = 0.2; // 每本升高

export interface SlotPose {
  x: number;
  y: number;
  scale: number;
  depth: number;
  roll: number;
}

/** j = 该书序号 − 当前焦点（可为小数） */
export function slotPose(j: number, angleStep: number): SlotPose {
  const phi = (j * angleStep * Math.PI) / 180;
  const x = RADIUS * Math.sin(phi);
  const z = RADIUS * Math.cos(phi);
  const y = -j * RISE;
  // 绕 x 轴把整个环向后倒：远端的书在屏幕上被抬高
  const y2 = y * Math.cos(TILT) + z * Math.sin(TILT);
  const z2 = -y * Math.sin(TILT) + z * Math.cos(TILT);
  const s = FOCAL / (FOCAL - z2);
  return { x: x * s, y: y2 * s, scale: s, depth: z2, roll: 6 - j * 6 };
}

/** 位置用 var(--book-h) 表达，视口变化时书阵跟着缩放，不依赖 JS 重算 */
export function slotTransform(p: SlotPose): string {
  const n = (v: number) => v.toFixed(4);
  return (
    `translate(-50%, -50%) translate(calc(var(--book-h) * ${n(p.x)}), calc(var(--book-h) * ${n(p.y)})) ` +
    `scale(${n(p.scale)}) rotate(${n(p.roll)}deg)`
  );
}

/** 焦点书相对螺旋轴的落点（单位：书高），用于对齐地面投影和暖光 */
export function focusOffset(): { x: number; y: number } {
  const p = slotPose(0, 0);
  return { x: p.x, y: p.y };
}
