// 下载门厅写实素材并压缩入库：旧木门 / 黄铜门牌（透明底 WebP）
import sharp from 'sharp';
import { writeFile, mkdir } from 'node:fs/promises';

const items = [
  { url: 'https://aka.doubaocdn.com/s/F1apcQeUnO', out: 'public/hall/door.webp', w: 700 },
  { url: 'https://aka.doubaocdn.com/s/TlIjqINURz', out: 'public/hall/plaque.webp', w: 760 },
];

await mkdir('public/hall', { recursive: true });

for (const it of items) {
  const res = await fetch(it.url);
  if (!res.ok) throw new Error(`下载失败 ${it.url}: ${res.status}`);
  const src = Buffer.from(await res.arrayBuffer());
  const meta = await sharp(src).metadata();
  const h = Math.round((meta.height / meta.width) * it.w);
  const buf = await sharp(src)
    .resize(it.w, h, { fit: 'cover' })
    .webp({ quality: 82, alphaQuality: 90, effort: 6 })
    .toBuffer();
  await writeFile(it.out, buf);
  console.log(`${it.out}  ${(buf.length / 1024).toFixed(1)} KB  ${it.w}x${h}  alpha=${meta.hasAlpha}`);
}

// 反光旧木地板（不透明，AVIF）
{
  const res = await fetch('https://aka.doubaocdn.com/s/VxOTl9nMsa');
  if (!res.ok) throw new Error(`下载地板失败: ${res.status}`);
  const buf = await sharp(Buffer.from(await res.arrayBuffer()))
    .resize(1600, 500, { fit: 'cover' })
    .avif({ quality: 50, effort: 6 })
    .toBuffer();
  await writeFile('public/textures/floor-hall.avif', buf);
  console.log(`public/textures/floor-hall.avif  ${(buf.length / 1024).toFixed(1)} KB`);
}
