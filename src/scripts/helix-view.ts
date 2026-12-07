// 螺旋书房交互
// 滚轮 / 触摸滑动 / 鼠标拖拽 / 方向键；惯性衰减 0.92；到头阻尼回弹，不循环。

import { slotPose, slotTransform } from '../lib/helix';

interface BookItem {
  title: string; type: string; year: number | string; words: number;
  href: string; date: string; excerpt: string; blank: boolean;
}

const TYPE_LABEL: Record<string, string> = {
  tech: '技术', review: '复盘', gear: '折腾', essay: '随笔', gallery: '影像',
};

const OPACITY = [1, 0.97, 0.9, 0.8, 0.68];
const BLUR = [0, 0.5, 1, 1.6, 2.4];

const root = document.querySelector<HTMLElement>('[data-room]');
if (root) init(root);

function init(root: HTMLElement) {
  const A = Number(root.dataset.angle);
  const books: BookItem[] = JSON.parse(
    root.querySelector('[data-books]')?.textContent ?? '[]'
  );
  const N = books.length;
  if (!N) return;

  const slots = [...root.querySelectorAll<HTMLElement>('[data-slot]')];
  const dots = [...root.querySelectorAll<HTMLElement>('[data-dot]')];
  const hud = {
    type: root.querySelector<HTMLElement>('[data-hud-type]')!,
    date: root.querySelector<HTMLElement>('[data-hud-date]')!,
    title: root.querySelector<HTMLElement>('[data-hud-title]')!,
    meta: root.querySelector<HTMLElement>('[data-hud-meta]')!,
    excerpt: root.querySelector<HTMLElement>('[data-hud-excerpt]')!,
    open: root.querySelector<HTMLAnchorElement>('[data-hud-open]')!,
  };
  const note = root.querySelector<HTMLElement>('[data-edge-note]')!;

  let current = Number(root.dataset.initial ?? N - 1);
  let offset = 0;            // 拖拽中的小数位移（单位：本）
  let velocity = 0;
  let raf = 0;
  const isMobile = () => matchMedia('(max-width: 767px)').matches;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 拖拽 1 书高的距离 ≈ 转过 1 本
  const DRAG = () => slots[0]?.offsetHeight ?? 400;

  function paint(pos: number) {
    const mobile = isMobile();
    const focusIndex = Math.round(pos);

    slots.forEach((slot, i) => {
      const j = i - pos;
      const pose = slotPose(j, A);
      const a = Math.min(Math.abs(Math.round(j)), 4);
      slot.style.transform = slotTransform(pose);
      // 越靠前（depth 越大）越在上层
      slot.style.zIndex = String(1000 + Math.round(pose.depth * 100));
      if (focusIndex === i) {
        slot.style.opacity = '1';
        slot.style.filter = 'none';
      } else {
        slot.style.opacity = String(OPACITY[a]);
        // 移动端不做模糊，多层实时模糊会把中端安卓打到 20fps 以下
        slot.style.filter = mobile ? `brightness(${(1 - a * 0.16).toFixed(2)})` : `blur(${BLUR[a]}px)`;
      }
      slot.style.visibility = mobile && Math.abs(j) > 1.5 ? 'hidden' : '';
      slot.dataset.focus = String(focusIndex === i);
    });
  }

  function syncHud() {
    const b = books[current];
    hud.type.textContent = b.blank ? '空册' : TYPE_LABEL[b.type] ?? '';
    hud.date.textContent = b.blank ? '书架还在长' : b.date;
    hud.title.textContent = b.blank ? '这本还没写' : b.title;
    // 长书名按字数缩字号，别让标题撑成七八行
    const t = hud.title.textContent ?? '';
    const len = [...t].reduce((a, c) => a + (c.charCodeAt(0) < 128 ? 0.55 : 1), 0);
    hud.title.style.setProperty('--hud-scale', String(Math.max(0.5, Math.min(1, 12 / Math.max(1, len)))));
    hud.meta.textContent = b.blank ? '' : `约 ${Math.max(1, Math.ceil(b.words / 300))} 分钟读完 · ${b.words} 字`;
    hud.excerpt.textContent = b.blank ? '这一格留给还没写下的故事。' : b.excerpt;
    if (b.blank) {
      hud.open.setAttribute('aria-disabled', 'true');
      hud.open.removeAttribute('href');
    } else {
      hud.open.removeAttribute('aria-disabled');
      hud.open.href = b.href;
    }
    dots.forEach((d) => d.setAttribute('aria-selected', String(Number(d.dataset.index) === current)));
  }

  function apply() { paint(current); syncHud(); }

  function flashEdge(msg: string) {
    note.textContent = msg;
    note.dataset.show = 'true';
    setTimeout(() => { note.dataset.show = 'false'; }, 1400);
  }

  function goTo(target: number, bounce = true) {
    const clamped = Math.max(0, Math.min(N - 1, target));
    const dir = target > clamped ? 1 : target < clamped ? -1 : 0;
    if (bounce && dir !== 0) {
      // 到头阻尼回弹：整排书沿螺旋多走 0.12 本再弹回，不循环
      paint(clamped + dir * 0.12);
      setTimeout(() => paint(clamped), 180);
      flashEdge(dir > 0 ? '已经是最新的一本' : '已经是最早的一本');
    }
    current = clamped;
    offset = 0;
    syncHud();
    if (!bounce || dir === 0) paint(current);
  }

  // ── 滚轮：累计 ±60 触发一本，节流 380ms ──
  let acc = 0, lastWheel = 0;
  root.addEventListener('wheel', (e) => {
    e.preventDefault();
    const now = performance.now();
    if (now - lastWheel < 380) return;
    acc += e.deltaY;
    if (Math.abs(acc) >= 60) {
      goTo(current + (acc < 0 ? 1 : -1));
      acc = 0;
      lastWheel = now;
    }
  }, { passive: false });

  // ── 拖拽 / 触摸：跟手 + 惯性 ──
  let dragging = false, moved = false, lastY = 0, samples: number[] = [];
  root.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('.hud, .rail')) return;
    dragging = true; moved = false; lastY = e.clientY; samples = []; velocity = 0;
    cancelAnimationFrame(raf);
    root.classList.add('dragging');
  });
  root.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dy = e.clientY - lastY;
    lastY = e.clientY;
    samples.push(dy);
    if (samples.length > 3) samples.shift();
    offset += dy / DRAG();
    if (Math.abs(offset) > 0.02) moved = true;
    paint(current + offset);
  });
  function release() {
    if (!dragging) return;
    dragging = false;
    root.classList.remove('dragging');
    velocity = (samples.reduce((s, v) => s + v, 0) / Math.max(1, samples.length)) / DRAG();
    if (calm()) { goTo(Math.round(current + offset)); return; }
    inertia();
  }
  function inertia() {
    velocity *= 0.92;
    offset += velocity;
    paint(current + offset);
    if (Math.abs(velocity) < 0.001) { goTo(Math.round(current + offset)); return; }
    raf = requestAnimationFrame(inertia);
  }
  root.addEventListener('pointerup', release);
  root.addEventListener('pointercancel', release);

  // ── 点击：非焦点书先转过来，不直接进入 ──
  slots.forEach((slot, i) => {
    slot.addEventListener('click', () => {
      if (moved || Math.abs(offset) > 0.05) return;
      if (i !== current) { goTo(i); return; }
      if (!books[i].blank) location.href = books[i].href;
    });
  });
  dots.forEach((d) => d.addEventListener('click', () => goTo(Number(d.dataset.index))));

  // ── 键盘 ──
  addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') { e.preventDefault(); goTo(current + 1); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); goTo(current - 1); }
    else if (e.key === 'Home') { e.preventDefault(); goTo(N - 1); }
    else if (e.key === 'End') { e.preventDefault(); goTo(0); }
    else if (e.key === 'Enter' && !books[current].blank) location.href = books[current].href;
  });

  apply();
}
