// 下载生成的纹理素材并压缩为 AVIF 入库（开发计划 T1.3–T1.5）
import sharp from 'sharp';
import { writeFile, mkdir } from 'node:fs/promises';

const items = [
  {
    url: 'https://aka.doubaocdn.com/s/VYzHSSV2CU',
    out: 'public/textures/newspaper-wall.avif',
    w: 1600, h: 1000, q: 48,
  },
  {
    // 书房报纸墙：整墙泛黄中文旧报，字迹不可辨
    url: 'https://aka.doubaocdn.com/s/8mimDm5KoH',
    out: 'public/textures/newspaper-wall-cn.avif',
    w: 1600, h: 1000, q: 48,
  },
  {
    url: 'https://aka.doubaocdn.com/s/8C4XH71CG8',
    out: 'public/textures/door-wood.avif',
    w: 512, h: 1024, q: 45,
  },
  {
    url: 'https://aka.doubaocdn.com/s/wVwVilbLqS',
    out: 'public/textures/cloth-weave.avif',
    w: 256, h: 256, q: 72, // q42 只有 0.4KB，织纹全丢；72 才保留细节
  },
  {
    // 门厅地面：横向拼接的深色胡桃木地板
    url: 'https://aka.doubaocdn.com/s/pcyUY3B3oP',
    out: 'public/textures/floor-wood.avif',
    w: 1400, h: 440, q: 50,
  },
  {
    // 书房地面：铺满泛黄旧报纸
    url: 'https://aka.doubaocdn.com/s/udk4HqELps',
    out: 'public/textures/floor-newspaper.avif',
    w: 1600, h: 500, q: 50,
  },
];

await mkdir('public/textures', { recursive: true });

for (const it of items) {
  const res = await fetch(it.url);
  if (!res.ok) throw new Error(`下载失败 ${it.url}: ${res.status}`);
  const src = Buffer.from(await res.arrayBuffer());
  const buf = await sharp(src)
    .resize(it.w, it.h, { fit: 'cover' })
    .avif({ quality: it.q, effort: 6 })
    .toBuffer();
  await writeFile(it.out, buf);
  console.log(`${it.out}  ${(buf.length / 1024).toFixed(1)} KB`);
}