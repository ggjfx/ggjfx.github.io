// 下载生成的写实精装书素材（透明底）并压缩为 WebP 入库
import sharp from 'sharp';
import { writeFile, mkdir } from 'node:fs/promises';

const items = [
  // 文章：技术 / 复盘
  { url: 'https://aka.doubaocdn.com/s/vJMBrflv9Q', out: 'public/books/navy.webp' },
  // 文章：装备折腾
  { url: 'https://aka.doubaocdn.com/s/JX5L3swgiL', out: 'public/books/brown.webp' },
  // 生活
  { url: 'https://aka.doubaocdn.com/s/KmaV9qeU5B', out: 'public/books/green.webp' },
];

const W = 800, H = 1067;
await mkdir('public/books', { recursive: true });

for (const it of items) {
  const res = await fetch(it.url);
  if (!res.ok) throw new Error(`下载失败 ${it.url}: ${res.status}`);
  const src = Buffer.from(await res.arrayBuffer());
  const meta = await sharp(src).metadata();
  const buf = await sharp(src)
    .resize(W, H, { fit: 'cover', position: 'centre' })
    .webp({ quality: 80, alphaQuality: 90, effort: 6 })
    .toBuffer();
  await writeFile(it.out, buf);
  // 透明通道体检：四角必须透明，中间必须不透明
  const { data, info } = await sharp(buf).raw().toBuffer({ resolveWithObject: true });
  const ch = info.channels;
  const a = (x, y) => data[(y * info.width + x) * ch + (ch === 4 ? 3 : 0)];
  console.log(
    `${it.out}  ${(buf.length / 1024).toFixed(1)} KB  src ${meta.width}x${meta.height} alpha=${meta.hasAlpha}  ` +
    `corners a=${a(2, 2)},${a(info.width - 3, 2)},${a(2, info.height - 3)},${a(info.width - 3, info.height - 3)}  ` +
    `center a=${a(400, 533)}`
  );
}
