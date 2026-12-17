// 生成 PWA / Android 所需 PNG 圖示（純 Node，無第三方依賴）
// 用法：node scripts/gen-icons.mjs
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'public', 'icons')
fs.mkdirSync(OUT, { recursive: true })

function crc32(buf) {
  let c = ~0
  for (const b of buf) {
    c ^= b
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1))
  }
  return (~c) >>> 0
}
function chunk(type, data) {
  const t = Buffer.from(type, 'ascii')
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])))
  return Buffer.concat([len, t, data, crc])
}
function writePng(file, size, rgba) {
  const raw = Buffer.alloc(size * (1 + size * 4))
  for (let y = 0; y < size; y++) {
    const row = y * (1 + size * 4)
    raw[row] = 0
    rgba.copy(raw, row + 1, y * size * 4, (y + 1) * size * 4)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
  fs.writeFileSync(file, png)
}

function draw(size, padRatio = 0) {
  const px = Buffer.alloc(size * size * 4)
  const pad = size * padRatio
  // 背景：品牌橙
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4
    const inside = x >= pad && x < size - pad && y >= pad && y < size - pad
    px[i] = inside ? 0xf1 : 0xff
    px[i + 1] = inside ? 0x6b : 0xf9
    px[i + 2] = inside ? 0x4b : 0xf5
    px[i + 3] = 255
  }
  const ell = (cx, cy, rx, ry) => {
    for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(size, Math.ceil(cy + ry)); y++) {
      for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(size, Math.ceil(cx + rx)); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry
        if (dx * dx + dy * dy <= 1) {
          const i = (y * size + x) * 4
          px[i] = 255; px[i + 1] = 255; px[i + 2] = 255; px[i + 3] = 255
        }
      }
    }
  }
  const s = size - 2 * pad
  ell(pad + s * 0.28, pad + s * 0.32, s * 0.085, s * 0.11)
  ell(pad + s * 0.43, pad + s * 0.25, s * 0.085, s * 0.11)
  ell(pad + s * 0.58, pad + s * 0.25, s * 0.085, s * 0.11)
  ell(pad + s * 0.73, pad + s * 0.32, s * 0.085, s * 0.11)
  ell(pad + s * 0.50, pad + s * 0.62, s * 0.235, s * 0.195)
  return px
}

writePng(path.join(OUT, 'icon-192.png'), 192, draw(192))
writePng(path.join(OUT, 'icon-512.png'), 512, draw(512))
writePng(path.join(OUT, 'icon-maskable-512.png'), 512, draw(512, 0.09))
console.log('icons written to', OUT)
