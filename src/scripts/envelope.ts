// 信封：拆开后展示联系方式，微信号可公开，直接渲染在卡片里，「复制」从卡片取值。
const env = document.querySelector<HTMLElement>('[data-envelope]');
const btn = env?.querySelector<HTMLButtonElement>('[data-envelope-btn]');
const card = env?.querySelector<HTMLElement>('[data-contact-card]');
const wechat = env?.querySelector<HTMLElement>('[data-wechat]');
const copy = env?.querySelector<HTMLButtonElement>('[data-copy]');

function set(open: boolean) {
  if (!env || !btn || !card) return;
  env.classList.toggle('is-open', open);
  btn.setAttribute('aria-expanded', String(open));
  card.hidden = !open;
  if (open) card.querySelector<HTMLElement>('a, button')?.focus();
}

btn?.addEventListener('click', () => set(!env?.classList.contains('is-open')));

copy?.addEventListener('click', async () => {
  if (!copy) return;
  try {
    await navigator.clipboard.writeText(wechat?.textContent?.trim() ?? '');
    copy.textContent = '已复制';
  } catch {
    copy.textContent = '复制失败';
  }
  setTimeout(() => {
    copy.textContent = '复制';
  }, 1600);
});