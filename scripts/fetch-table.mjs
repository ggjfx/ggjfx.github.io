// 生活门 v3「一张长桌」素材：桌面木纹 + 透明底桌面物件
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const OUT = 'public/table';
await mkdir(OUT, { recursive: true });

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function save(name, buf) {
  await writeFile(`${OUT}/${name}`, buf);
  const m = await sharp(buf).metadata();
  console.log(`public/table/${name.padEnd(16)} ${(buf.length / 1024).toFixed(1).padStart(7)} KB  ${m.width}x${m.height}`);
}

// ── 桌面：正俯视旧木纹，固定铺满视口 ──
{
  const raw = await get('https://aka.doubaocdn.com/s/UpgeczwVS6');
  const out = await sharp(raw).resize({ width: 1920 }).avif({ quality: 54, effort: 6 }).toBuffer();
  await save('desk.avif', out);
}

// ── 物件：透明底 WebP ──
const ITEMS = [
  ['journal', 'https://aka.doubaocdn.com/s/RgmtgZYLyv', 1400, 82],
  ['flower', 'https://aka.doubaocdn.com/s/FCVqr5NTcK', 420, 80],
  ['stamp', 'https://aka.doubaocdn.com/s/AKaq3UM56G', 360, 80],
  ['notebook', 'https://aka.doubaocdn.com/s/ETxi8KUFmW', 1240, 82],
  ['photo-sea', 'https://aka.doubaocdn.com/s/Taoxe1n524', 780, 82],
  ['photo-rocks', 'https://aka.doubaocdn.com/s/mD5cpqU0wz', 760, 76],
  ['ticket', 'https://aka.doubaocdn.com/s/TnnXrYyyVH', 560, 80],
  ['film', 'https://aka.doubaocdn.com/s/bSHVWGv3vC', 560, 80],
  ['pen', 'https://aka.doubaocdn.com/s/mEkUUpEyNJ', 820, 80],
  ['postcard', 'https://aka.doubaocdn.com/s/tV7AxtCWjU', 760, 78],
];

for (const [name, url, width, quality] of ITEMS) {
  const raw = await get(url);
  const out = await sharp(raw)
    .resize({ width })
    .webp({ quality, alphaQuality: 90, effort: 6 })
    .toBuffer();
  await save(`${name}.webp`, out);
}