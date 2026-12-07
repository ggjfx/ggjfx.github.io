// 下载门厅 v2 素材（掉皮旧墙 / 木门框 / 木门扇 / 木牌），压缩入库并量出框内开口位置
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const OUT = 'public/hall2';
await mkdir(OUT, { recursive: true });

const assets = [
  { name: 'wall', url: 'https://aka.doubaocdn.com/s/eUUlGclVtp', w: 2000, fmt: 'avif' },
  { name: 'frame', url: 'https://aka.doubaocdn.com/s/zrBOTTHsZW', w: 960, fmt: 'webp' },
  { name: 'leaf', url: 'https://aka.doubaocdn.com/s/Q6STc3fhKS', w: 900, fmt: 'webp' },
  { name: 'plaque', url: 'https://aka.doubaocdn.com/s/FCzr4NUWi1', w: 1100, fmt: 'webp' },
];

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

// 找「门洞」：统计每列/每行里近乎全黑且不透明的像素占比
async function measureHole(buf) {
  const img = sharp(buf);
  const { width, height } = await img.metadata();
  const { data, info } = await img.clone().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const ch = info.channels;
  const dark = (x, y) => {
    const i = (y * info.width + x) * ch;
    const a = data[i + 3];
    if (a < 128) return false;
    const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    return l < 26;
  };
  const cols = new Array(info.width).fill(0);
  const rows = new Array(info.height).fill(0);
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (dark(x, y)) { cols[x]++; rows[y]++; }
  const span = (arr, total) => {
    const thr = total * 0.35;
    let s = -1, e = -1;
    for (let i = 0; i < arr.length; i++) if (arr[i] > thr) { if (s < 0) s = i; e = i; }
    return [s, e];
  };
  const [x0, x1] = span(cols, info.height);
  const [y0, y1] = span(rows, info.width);
  const src = { width, height };
  return {
    src,
    out: { width: info.width, height: info.height },
    left: +(x0 / info.width * 100).toFixed(2),
    right: +((info.width - 1 - x1) / info.width * 100).toFixed(2),
    top: +(y0 / info.height * 100).toFixed(2),
    bottom: +((info.height - 1 - y1) / info.height * 100).toFixed(2),
    holeW: +((x1 - x0) / info.width * 100).toFixed(2),
    holeH: +((y1 - y0) / info.height * 100).toFixed(2),
  };
}

for (const a of assets) {
  const raw = await get(a.url);
  let pipe = sharp(raw).trim({ threshold: 12 });
  const trimmed = await pipe.toBuffer();
  const meta = await sharp(trimmed).metadata();
  const w = Math.min(a.w, meta.width);
  pipe = sharp(trimmed).resize({ width: w, withoutEnlargement: true });
  const out = a.fmt === 'avif'
    ? await pipe.avif({ quality: 62, effort: 6 }).toBuffer()
    : await pipe.webp({ quality: 84, alphaQuality: 92, effort: 6 }).toBuffer();
  const path = `${OUT}/${a.name}.${a.fmt}`;
  await writeFile(path, out);
  const m = await sharp(out).metadata();
  console.log(`${path}  ${(out.length / 1024).toFixed(1)} KB  ${m.width}x${m.height}`);
  if (a.name === 'frame') console.log('  hole:', JSON.stringify(await measureHole(out)));
  if (a.name === 'leaf') {
    const lm = await sharp(out).metadata();
    console.log(`  leaf aspect ${(lm.width / lm.height).toFixed(4)}`);
  }
}
