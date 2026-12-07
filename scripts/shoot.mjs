// 用本机 Edge 截图验收（不下载浏览器二进制）
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const BASE = process.env.BASE ?? 'http://localhost:4321';
const OUT = 'shots';
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge', headless: true });

async function shot(name, { width, height, path = '/', hover = null, full = false, wait = 900, keys = [], scrollTo = null, click = null }) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  if (click) await page.click(click);
  if (hover) await page.hover(hover);
  for (const k of keys) { await page.keyboard.press(k); await page.waitForTimeout(750); }
  if (scrollTo !== null) {
    // 固定背景层在整页截图里只画第一屏，移动端改为真实视口 + 滚动位置截图
    await page.evaluate((y) => window.scrollTo(0, y), scrollTo);
  }
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
  console.log(`${name}.png  ${width}x${height}${errors.length ? '  ERRORS: ' + errors.join(' | ') : '  ok'}`);
  await page.close();
}

await shot('hall-desktop', { width: 1600, height: 1000 });
await shot('hall-hover', { width: 1600, height: 1000, hover: '.doors a:nth-child(2)' });
await shot('hall-mobile', { width: 390, height: 844 });
await shot('hall-mobile-scrolled', { width: 390, height: 844, scrollTo: 100000 });
await shot('hall-1366', { width: 1366, height: 768 });

// 履历墙：默认光斑落在名字上 / 鼠标移到信封上 / 移动端
await shot('me-desktop', { width: 1600, height: 1000, path: '/me' });
await shot('me-torch', { width: 1600, height: 1000, path: '/me', hover: '[data-envelope]' });
await shot('me-envelope', { width: 1600, height: 1000, path: '/me', click: '[data-envelope-btn]' });
await shot('me-mobile', { width: 390, height: 844, path: '/me' });

await shot('room-writing', { width: 1600, height: 1000, path: '/writing' });
await shot('room-writing-prev', { width: 1600, height: 1000, path: '/writing', keys: ['ArrowDown'] });
await shot('room-life', { width: 1600, height: 1000, path: '/life' });
await shot('room-1366', { width: 1366, height: 768, path: '/writing' });
await shot('room-mobile', { width: 390, height: 844, path: '/writing' });

await browser.close();