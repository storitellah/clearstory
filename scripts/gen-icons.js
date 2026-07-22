/**
 * Generate PWA icons (192px + 512px PNG) without any image dependencies.
 * Draws the Narretrieve "N" in paper on a coral rounded square, writing
 * raw RGBA pixels and encoding a valid PNG with zlib.
 *
 * Run: node scripts/gen-icons.js
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const CORAL = [0xcf, 0x77, 0x52];
const PAPER = [0xf8, 0xf8, 0xf8];

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, pixels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  // filter byte 0 per row
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    pixels.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function drawIcon(size) {
  const px = Buffer.alloc(size * size * 4);
  const radius = size * 0.22;
  const cx = (x, lo, hi) => x >= lo && x < hi;

  // Rounded-square coral background
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let inside = true;
      const corners = [
        [radius, radius],
        [size - radius, radius],
        [radius, size - radius],
        [size - radius, size - radius],
      ];
      if ((x < radius || x >= size - radius) && (y < radius || y >= size - radius)) {
        inside = corners.some(([ccx, ccy]) => (x - ccx) ** 2 + (y - ccy) ** 2 <= radius ** 2);
      }
      const idx = (y * size + x) * 4;
      if (inside) {
        px[idx] = CORAL[0];
        px[idx + 1] = CORAL[1];
        px[idx + 2] = CORAL[2];
        px[idx + 3] = 255;
      }
    }
  }

  // Letter "N": two vertical stems + diagonal, in paper
  const mTop = size * 0.28;
  const mBot = size * 0.74;
  const left = size * 0.3;
  const right = size * 0.7;
  const stem = size * 0.085;
  const diagW = size * 0.1;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (y < mTop || y >= mBot) continue;
      let hit = cx(x, left, left + stem) || cx(x, right - stem, right);
      if (!hit) {
        // diagonal from (left, mTop) to (right - stem, mBot)
        const tY = (y - mTop) / (mBot - mTop);
        const dx = left + stem / 2 + tY * (right - stem - left - stem / 2);
        hit = Math.abs(x - dx) <= diagW / 2;
      }
      if (hit) {
        const idx = (y * size + x) * 4;
        px[idx] = PAPER[0];
        px[idx + 1] = PAPER[1];
        px[idx + 2] = PAPER[2];
        px[idx + 3] = 255;
      }
    }
  }
  return encodePng(size, px);
}

const outDir = path.join(__dirname, '..', 'frontend', 'icons');
fs.mkdirSync(outDir, { recursive: true });
for (const size of [192, 512]) {
  const file = path.join(outDir, `icon-${size}.png`);
  fs.writeFileSync(file, drawIcon(size));
  console.log('wrote', file);
}
