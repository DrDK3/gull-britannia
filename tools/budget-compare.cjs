// Compare two pictures (or two folders of pictures with the same names): mean and largest absolute difference per
// channel, how many pixels differ by more than a threshold, and a difference image (amplified ×8) for each pair.
//
//   node tools/budget-compare.cjs <before.png|dir> <after.png|dir> [diffdir]
//
// THRESH (default 24 of 255) is what counts as a visible difference for the pixel count. No dependencies: PNGs are
// read and written with Node's zlib (8-bit RGB or RGBA, as Chromium's screenshots are).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function readPng(file) {
  const buf = fs.readFileSync(file);
  let o = 8;
  let w = 0, h = 0, type = 0;
  const idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o);
    const t = buf.toString('ascii', o + 4, o + 8);
    const d = buf.subarray(o + 8, o + 8 + len);
    if (t === 'IHDR') {
      w = d.readUInt32BE(0);
      h = d.readUInt32BE(4);
      if (d[8] !== 8 || d[12] !== 0) throw new Error(`${file}: only 8-bit non-interlaced PNGs`);
      type = d[9];
    } else if (t === 'IDAT') idat.push(d);
    else if (t === 'IEND') break;
    o += 12 + len;
  }
  const ch = type === 6 ? 4 : type === 2 ? 3 : 0;
  if (!ch) throw new Error(`${file}: colour type ${type} not handled`);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * ch;
  const out = Buffer.alloc(w * h * 4);
  const prev = Buffer.alloc(stride);
  const cur = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    raw.copy(cur, 0, y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? cur[x - ch] : 0;
      const b = prev[x];
      const c = x >= ch ? prev[x - ch] : 0;
      let v = cur[x];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      out[(y * w + x) * 4] = cur[x * ch];
      out[(y * w + x) * 4 + 1] = cur[x * ch + 1];
      out[(y * w + x) * 4 + 2] = cur[x * ch + 2];
      out[(y * w + x) * 4 + 3] = ch === 4 ? cur[x * ch + 3] : 255;
    }
    cur.copy(prev);
  }
  return { w, h, px: out };
}

function crc32(b) {
  let c = ~0;
  for (let i = 0; i < b.length; i++) {
    c ^= b[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function writePng(file, w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  const chunk = (t, d) => {
    const l = Buffer.alloc(4);
    l.writeUInt32BE(d.length);
    const td = Buffer.concat([Buffer.from(t, 'ascii'), d]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc32(td));
    return Buffer.concat([l, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

function compare(fa, fb, diffFile) {
  const A = readPng(fa);
  const B = readPng(fb);
  if (A.w !== B.w || A.h !== B.h) return { error: `sizes differ: ${A.w}×${A.h} and ${B.w}×${B.h}` };
  const thresh = +(process.env.THRESH || 24);
  const sum = [0, 0, 0];
  const max = [0, 0, 0];
  let over = 0;
  const d = Buffer.alloc(A.w * A.h * 4);
  for (let i = 0; i < A.w * A.h; i++) {
    let big = 0;
    for (let c = 0; c < 3; c++) {
      const x = Math.abs(A.px[i * 4 + c] - B.px[i * 4 + c]);
      sum[c] += x;
      if (x > max[c]) max[c] = x;
      if (x > big) big = x;
      d[i * 4 + c] = Math.min(255, x * 8);
    }
    d[i * 4 + 3] = 255;
    if (big > thresh) over++;
  }
  const n = A.w * A.h;
  if (diffFile) writePng(diffFile, A.w, A.h, d);
  return { mean: sum.map((s) => +(s / n).toFixed(3)), max, overThreshold: over, overShare: +((100 * over) / n).toFixed(3) + '%' };
}

const [a, b, diffDir] = process.argv.slice(2);
if (!a || !b) {
  console.error('usage: node tools/budget-compare.cjs <before.png|dir> <after.png|dir> [diffdir]');
  process.exit(2);
}
if (diffDir) fs.mkdirSync(diffDir, { recursive: true });
const pairs = fs.statSync(a).isDirectory() ? fs.readdirSync(a).filter((f) => f.endsWith('.png') && fs.existsSync(path.join(b, f))).map((f) => [path.join(a, f), path.join(b, f), f]) : [[a, b, path.basename(a)]];
for (const [x, y, name] of pairs) {
  const r = compare(x, y, diffDir ? path.join(diffDir, name.replace(/\.png$/, '-diff.png')) : undefined);
  console.log(`${name.padEnd(36)} ${r.error ?? `mean ${r.mean.join('/')}  max ${r.max.join('/')}  >${process.env.THRESH || 24}: ${r.overThreshold} px (${r.overShare})`}`);
}
