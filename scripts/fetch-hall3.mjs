// 门厅 v3 素材：与深褐旧木门同色系的掉皮旧墙 + 旧宽木地板
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const OUT = 'public/hall3';
await mkdir(OUT, { recursive: true });

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

// ── 墙 ──
{
  const raw = await get('https://aka.doubaocdn.com/s/UbN3Ws2wXE');
  const out = await sharp(raw)
    .resize({ width: 2000 })
    .avif({ quality: 58, effort: 6 })
    .toBuffer();
  await writeFile(`${OUT}/wall.avif`, out);
  const m = await sharp(out).metadata();
  console.log(`public/hall3/wall.avif   ${(out.length / 1024).toFixed(1)} KB  ${m.width}x${m.height}`);
}

// ── 地板：裁掉上沿的远景墙，只留地面 ──
{
  const raw = await get('https://aka.doubaocdn.com/s/t5ZOxkl4ww');
  const src = sharp(raw);
  const meta = await src.metadata();
  const cut = Math.round(meta.height * 0.2);
  const out = await sharp(raw)
    .extract({ left: 0, top: cut, width: meta.width, height: meta.height - cut })
    .resize({ width: 2400 })
    .avif({ quality: 56, effort: 6 })
    .toBuffer();
  await writeFile(`${OUT}/floor.avif`, out);
  const m = await sharp(out).metadata();
  console.log(`public/hall3/floor.avif  ${(out.length / 1024).toFixed(1)} KB  ${m.width}x${m.height}  (cropped ${cut}px)`);
}
