import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

function crc32(buf) {
  let c = ~0
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i]
    for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, crc])
}

const ink = [22 / 255, 20 / 255, 16 / 255]
const brass = [196 / 255, 163 / 255, 107 / 255]
const paper = [244 / 255, 231 / 255, 208 / 255]

function blend(dst, rgb, cover) {
  if (cover <= 0) return dst
  const outA = cover + dst.a * (1 - cover)
  if (outA <= 0) return { r: 0, g: 0, b: 0, a: 0 }
  return {
    r: (rgb[0] * cover + dst.r * dst.a * (1 - cover)) / outA,
    g: (rgb[1] * cover + dst.g * dst.a * (1 - cover)) / outA,
    b: (rgb[2] * cover + dst.b * dst.a * (1 - cover)) / outA,
    a: outA,
  }
}

function circle(px, py, cx, cy, radius) {
  return Math.max(0, Math.min(1, 0.65 - (Math.hypot(px - cx, py - cy) - radius)))
}

function distToSeg(px, py, ax, ay, bx, by) {
  const abx = bx - ax
  const aby = by - ay
  const denom = abx * abx + aby * aby
  const t = denom === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / denom))
  return Math.hypot(px - (ax + abx * t), py - (ay + aby * t))
}

function sample(px, py, size) {
  let color = { r: 0, g: 0, b: 0, a: 0 }
  color = blend(color, ink, 1)
  const cx = size / 2
  const cy = size / 2
  color = blend(color, brass, circle(px, py, cx, cy, size * 0.312))
  color = blend(color, ink, circle(px, py, cx, cy, size * 0.258))
  const points = [
    [cx - size * 0.145, cy + size * 0.155],
    [cx - size * 0.145, cy - size * 0.125],
    [cx, cy + size * 0.04],
    [cx + size * 0.145, cy - size * 0.125],
    [cx + size * 0.145, cy + size * 0.155],
  ]
  let distance = Infinity
  for (let i = 0; i < points.length - 1; i += 1) {
    distance = Math.min(distance, distToSeg(px, py, points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]))
  }
  const stroke = size * 0.036
  color = blend(color, paper, Math.max(0, Math.min(1, stroke / 2 + 0.7 - distance)))
  return color
}

function png(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size)
  const samples = 2
  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 4 + 1)
    raw[row] = 0
    for (let x = 0; x < size; x += 1) {
      let r = 0
      let g = 0
      let b = 0
      let a = 0
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const color = sample(x + (sx + 0.5) / samples, y + (sy + 0.5) / samples, size)
          r += color.r
          g += color.g
          b += color.b
          a += color.a
        }
      }
      const count = samples * samples
      const i = row + 1 + x * 4
      raw[i] = Math.round((r / count) * 255)
      raw[i + 1] = Math.round((g / count) * 255)
      raw[i + 2] = Math.round((b / count) * 255)
      raw[i + 3] = Math.round((a / count) * 255)
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

writeFileSync(new URL('../public/pwa-192.png', import.meta.url), png(192))
writeFileSync(new URL('../public/pwa-512.png', import.meta.url), png(512))
writeFileSync(new URL('../public/apple-touch-icon.png', import.meta.url), png(180))
console.log('icons written')
