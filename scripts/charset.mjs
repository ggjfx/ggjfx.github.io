// 扫描全站实际用字，生成子集字符表（开发计划 T1.6）
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, extname } from 'node:path';

const ROOTS = ['src'];
const EXT = new Set(['.md', '.mdx', '.astro', '.ts', '.js']);

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (EXT.has(extname(e.name))) yield p;
  }
}

const set = new Map();
// 手写体只用在标题、日期、图注、标签这些短处，单独收一份小字符集，别为装饰背整份字库
const hand = new Map();
const bump = (m, ch) => m.set(ch, (m.get(ch) ?? 0) + 1);
const HAND_WORDS =
  '读全文回到门厅全部文字生活最新的摆在最前随笔技术复盘折腾影像字年月日星期一二三四五六天晴雨阴风海山夜路光' +
  '野记册扉页这本子左边两枚书签一枚目录一枚日历右下角折起的地方翻下一页照片可以拿起来看共篇就写到这儿还厚慢写' +
  '这个月没有记录画圈了东西点一下就过去还放下桌上下天贴撕规则';

// 基础集：ASCII 可见字符 + 中文常用标点
for (let i = 32; i <= 126; i++) {
  bump(set, String.fromCharCode(i));
  bump(hand, String.fromCharCode(i));
}
for (const ch of '，。、；：？！“”‘’（）《》【】—…·～￥％℃①②③④⑤「」『』') {
  bump(set, ch);
  bump(hand, ch);
}
for (const ch of HAND_WORDS) bump(hand, ch);

const isCJK = (ch) => {
  const cp = ch.codePointAt(0);
  return (cp >= 0x4e00 && cp <= 0x9fff) || (cp >= 0x3000 && cp <= 0x303f) || (cp >= 0xff00 && cp <= 0xffef);
};

for (const root of ROOTS) {
  for await (const file of walk(root)) {
    let txt = await readFile(file, 'utf8');
    // 文章的标题 / 副标题 / 引言 / 标签会上手写体，frontmatter 单独收进 hand
    if (file.includes('content') && file.includes('posts')) {
      const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(txt)?.[1] ?? '';
      for (const line of fm.split(/\r?\n/)) {
        if (!/^(title|subtitle|excerpt|tags):/.test(line)) continue;
        for (const ch of line) if (isCJK(ch)) bump(hand, ch);
      }
    }
    // 代码注释不上屏，剔除后再收字，否则字符集虚胖
    txt = txt
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/<!--[\s\S]*?-->/g, '');
    for (const ch of txt) {
      // 只收 CJK 统一表意文字 + 中文标点 + 全角字符，其余交给西文回退
      if (isCJK(ch)) bump(set, ch);
    }
  }
}

// 按出现频次从高到低排：字体分块时常用字集中在第一块，多数页面只下那一块
const byFreq = (m) =>
  [...m.keys()].sort((a, b) => (m.get(b) - m.get(a)) || (a.codePointAt(0) - b.codePointAt(0))).join('');

const chars = byFreq(set);
await writeFile('scripts/chars.txt', chars, 'utf8');
const cjk = [...set.keys()].filter((c) => c.codePointAt(0) >= 0x4e00).length;
console.log(`字符集：${set.size} 个（其中汉字 ${cjk} 个）`);

const handChars = byFreq(hand);
await writeFile('scripts/chars-hand.txt', handChars, 'utf8');
console.log(`手写子集：${hand.size} 个（其中汉字 ${[...hand.keys()].filter((c) => c.codePointAt(0) >= 0x4e00).length} 个）`);