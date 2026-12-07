// 下载门厅陈设（透明底）并压缩为带 alpha 的 WebP 入库
import sharp from 'sharp';
import { writeFile, mkdir } from 'node:fs/promises';

const items = [
  { url: 'https://aka.doubaocdn.com/s/PbVQpGbJbH', out: 'public/textures/props-left.webp', w: 760, q: 78 },
  { url: 'https://aka.doubaocdn.com/s/V26vEH9AJq', out: 'public/textures/props-right.webp', w: 640, q: 78 },
];

await mkdir('public/textures', { recursive: true });

for (const it of items) {
  const res = await fetch(it.url);
  if (!res.ok) throw new Error(`下载失败 ${it.url}: ${res.status}`);
  const src = Buffer.from(await res.arrayBuffer());
  const meta = await sharp(src).metadata();
  let img = sharp(src);
  if (meta.hasAlpha) {
    // 裁掉四周透明边，定位时更好对齐
    img = img.trim({ threshold: 10 });
  }
  const buf = await img
    .resize({ width: it.w, withoutEnlargement: true })
    .webp({ quality: it.q, alphaQuality: 90, effort: 6 })
    .toBuffer();
  await writeFile(it.out, buf);
  const out = await sharp(buf).metadata();
  console.log(`${it.out}  ${(buf.length / 1024).toFixed(1)} KB  ${out.width}x${out.height}  alpha=${out.hasAlpha}`);
}
