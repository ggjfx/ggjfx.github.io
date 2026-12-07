// 按需拉取字体子集（开发计划 T1.6）
// 实测：Google Fonts 可达，jsDelivr / GitHub raw 在本机 SSL 失败，故走 Google text= 子集接口。
// 坑：text= 太长时 Google 会忽略它，退回整套 CJK 分片（100 个文件 / 5MB+）。
//     所以自己把字符表切成小块分别请求，再给每块写精确的 unicode-range，
//     浏览器只下当前页面真正用得到的那几块。
import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// 每族只取一个字重，粗细差异交给 font-synthesis
const families = [
  { query: 'Noto+Serif+SC', css: 'Noto Serif SC', weights: [600], out: 'serif' },
  { query: 'Noto+Sans+SC', css: 'Noto Sans SC', weights: [400], out: 'sans' },
  // 手账上的手写字：只喂标题/日期/图注/标签那份小字符集
  { query: 'Long+Cang', css: 'Long Cang', weights: [400], out: 'hand', chars: 'chars-hand.txt' },
];

const MAX = 400; // 单次请求字符数上限，超了 Google 就不认 text=

await mkdir('public/fonts', { recursive: true });
// 清掉上一轮的产物，避免残留分片越堆越多
for (const f of await readdir('public/fonts')) {
  if (f.endsWith('.woff2')) await unlink(`public/fonts/${f}`);
}

let total = 0;
const faces = [];

/** 把一串码位压成 unicode-range，连续的合并 */
function rangeOf(str) {
  const cps = [...new Set([...str].map((c) => c.codePointAt(0)))].sort((a, b) => a - b);
  const out = [];
  let i = 0;
  while (i < cps.length) {
    let j = i;
    while (j + 1 < cps.length && cps[j + 1] === cps[j] + 1) j++;
    const hex = (n) => n.toString(16).toUpperCase();
    out.push(i === j ? `U+${hex(cps[i])}` : `U+${hex(cps[i])}-${hex(cps[j])}`);
    i = j + 1;
  }
  return out.join(',');
}

/** 请求一块字符；若 Google 仍退回分片，就对半拆开重试 */
async function grab(f, text) {
  const url =
    `https://fonts.googleapis.com/css2?family=${f.query}:wght@${f.weights.join(';')}` +
    `&text=${encodeURIComponent(text)}&display=swap`;
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`CSS 请求失败 ${f.query}: ${res.status}`);
  const css = await res.text();
  const blocks = css.match(/@font-face\s*\{[^}]*\}/g) ?? [];
  if (!blocks.length) throw new Error(`未解析到 @font-face：${f.query}`);

  const byUrl = new Map();
  for (const b of blocks) {
    const w = /font-weight:\s*(\d+)/.exec(b)?.[1] ?? '400';
    const u = /url\((https:\/\/[^)]+)\)\s*format\('woff2'\)/.exec(b)?.[1];
    if (!u) continue;
    if (!byUrl.has(u)) byUrl.set(u, new Set());
    byUrl.get(u).add(Number(w));
  }
  if (!byUrl.size) throw new Error(`未解析到 woff2 地址：${f.query}`);

  if (byUrl.size > f.weights.length) {
    if (text.length <= 40) throw new Error(`${f.query} 在 ${text.length} 字时仍退回分片`);
    const mid = Math.ceil(text.length / 2);
    return [...(await grab(f, text.slice(0, mid))), ...(await grab(f, text.slice(mid)))];
  }
  return [{ text, byUrl }];
}

for (const f of families) {
  const all = (await readFile(`scripts/${f.chars ?? 'chars.txt'}`, 'utf8')).trim();
  const pieces = [];
  for (let i = 0; i < all.length; i += MAX) pieces.push(all.slice(i, i + MAX));

  const parts = [];
  for (const p of pieces) parts.push(...(await grab(f, p)));

  let idx = 0;
  for (const part of parts) {
    for (const [u, weights] of part.byUrl) {
      const fr = await fetch(u, { headers: { 'User-Agent': UA } });
      if (!fr.ok) throw new Error(`字体下载失败: ${fr.status}`);
      const buf = Buffer.from(await fr.arrayBuffer());
      const file = `${f.out}-${idx++}.woff2`;
      await writeFile(`public/fonts/${file}`, buf);
      total += buf.length;

      const ws = [...weights].sort((a, b) => a - b);
      const range = ws.length > 1 ? `${ws[0]} ${ws[ws.length - 1]}` : `${ws[0]}`;
      faces.push(
        `@font-face {\n  font-family: '${f.css}';\n  font-style: normal;\n` +
          `  font-weight: ${range};\n  font-display: swap;\n` +
          `  src: url('/fonts/${file}') format('woff2');\n` +
          `  unicode-range: ${rangeOf(part.text)};\n}`
      );
      console.log(`public/fonts/${file}  ${(buf.length / 1024).toFixed(1)} KB  ${[...part.text].length} 字`);
    }
  }
}

await writeFile('src/styles/fonts.css', faces.join('\n\n') + '\n', 'utf8');
console.log(`字体合计 ${(total / 1024).toFixed(1)} KB，共 ${faces.length} 个分块，已生成 src/styles/fonts.css`);