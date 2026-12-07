// 门厅交互：点门 → 门被推开、画面渐暗 → 落地页从黑里渐显
// 不支持动画的环境降级为普通跳转，不白屏。

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FADE_OUT = 460;

function getVeil(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-veil]');
}

// 让这层黑从当前状态（多半是入场后已透明）过渡到全黑
function dim(veil: HTMLElement) {
  veil.style.animation = 'none';
  veil.style.opacity = '0';
  void veil.offsetHeight; // 强制回流，否则下面的 1 不会触发过渡
  veil.style.transition = `opacity ${FADE_OUT}ms cubic-bezier(0.4, 0, 0.7, 1)`;
  veil.style.opacity = '1';
}

document.querySelectorAll<HTMLAnchorElement>('[data-door]').forEach((door) => {
  door.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const href = door.href;

    // 新标签页打开照旧
    if (CALM || !getVeil()) { location.href = href; return; }

    // 点击的反馈就是画面渐暗，门不动（门扇大开反而露出门洞里那块黑）
    document.body.classList.add('is-leaving');
    dim(getVeil()!);

    setTimeout(() => { location.href = href; }, FADE_OUT + 40);
  });
});

// 从「后退」回来时（bfcache 还原），把遮罩与开门状态复位
addEventListener('pageshow', (e) => {
  if (!(e as PageTransitionEvent).persisted) return;
  document.body.classList.remove('is-leaving');
  document.querySelectorAll('[data-door]').forEach((d) => d.classList.remove('is-opening'));
  const veil = getVeil();
  if (veil) {
    veil.style.animation = 'none';
    veil.style.transition = 'none';
    veil.style.opacity = '0';
  }
});
