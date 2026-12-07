// 生活门「一本旧册子」素材：旧纸页 + 旧皮革封面
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const OUT = 'public/book';
await mkdir(OUT, { recursive: true });

const ITEMS = [
  { url: 'https://aka.doubaocdn.com/s/ifbnYHkgEE', name: 'paper', w: 940, q: 70, crop: 30 },
  { url: 'https://aka.doubaocdn.com/s/wUEcteSIiD', name: 'leather', w: 760, q: 56 },
];

for (const it of ITEMS) {
  const res = await fetch(it.url);
  if (!res.ok) throw new Error(`${it.name}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const out = `${OUT}/${it.name}.webp`;
  let pipe = sharp(buf).resize({ width: it.w });
  // 纸页扫描图自带一圈发白的边，裁掉，否则两页在订口会拼出一条白缝
  if (it.crop) {
    const src = await sharp(buf).metadata();
    const h = Math.round((src.height * it.w) / src.width);
    const c = it.crop;
    pipe = sharp(await pipe.toBuffer()).extract({ left: c, top: c, width: it.w - c * 2, height: h - c * 2 });
  }
  const info = await pipe.webp({ quality: it.q }).toFile(out);
  console.log(`${out}  ${info.width}×${info.height}  ${(info.size / 1024).toFixed(1)}KB`);
}