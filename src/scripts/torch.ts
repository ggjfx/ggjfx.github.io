// 履历墙手电筒：鼠标到哪里，哪里亮。
// 三层元素由这里创建，所以禁用 JS 时页面就是普通亮着的墙。
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;

for (const cls of ['torch-light', 'torch-dark', 'torch-warm']) {
  const el = document.createElement('div');
  el.className = cls;
  el.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el);
}

// 初始光斑落在名字上，并夹在首屏范围内
const hero = document.querySelector<HTMLElement>('[data-wall-hero]');
const r = hero?.getBoundingClientRect();
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
let tx = r ? clamp(r.left + r.width * 0.5, 160, innerWidth - 160) : innerWidth * 0.5;
let ty = r ? clamp(r.top + r.height * 0.5, 160, innerHeight - 160) : innerHeight * 0.42;
let cx = tx;
let cy = ty;

function paint() {
  root.style.setProperty('--mx', `${cx.toFixed(1)}px`);
  root.style.setProperty('--my', `${cy.toFixed(1)}px`);
}
paint();
if (!fine) root.classList.add('torch-coarse');

let raf = 0;
function tick() {
  // 光斑比鼠标慢半拍，像真的举着手电
  const k = calm ? 1 : 0.2;
  cx += (tx - cx) * k;
  cy += (ty - cy) * k;
  paint();
  if (Math.abs(tx - cx) > 0.5 || Math.abs(ty - cy) > 0.5) raf = requestAnimationFrame(tick);
  else raf = 0;
}
function moveTo(x: number, y: number) {
  tx = x;
  ty = y;
  if (!raf) raf = requestAnimationFrame(tick);
}

addEventListener(
  'pointermove',
  (e) => {
    root.classList.add('torch-live');
    moveTo(e.clientX, e.clientY);
  },
  { passive: true },
);

// 鼠标离开窗口：别留一屏黑，退回柔和压暗
document.addEventListener('pointerleave', () => root.classList.remove('torch-live'));
document.addEventListener('mouseenter', () => root.classList.add('torch-live'));

// 键盘用户：光跟着焦点走
document.addEventListener('focusin', (e) => {
  const el = e.target as HTMLElement | null;
  if (!el || el === document.body) return;
  const b = el.getBoundingClientRect();
  if (!b.width && !b.height) return;
  root.classList.add('torch-live');
  moveTo(b.left + b.width / 2, b.top + b.height / 2);
});
