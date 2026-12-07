// Rebuild the six small snow textures used by christmas-bar-snow.css.
// Each PNG shares the same physical contact line, 13 CSS units into 22.
const fs = require('node:fs')
const path = require('node:path')
const zlib = require('node:zlib')
const colors = require('tailwindcss/colors')
const dir = path.join(__dirname, '../src/assets/seasonal/snow-bar')
fs.mkdirSync(dir, { recursive: true })
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n >>> 0
})
function chunk(type, data) {
  const t = Buffer.from(type)
  let crc = 0xffffffff
  for (const b of t) crc = crcTable[(crc ^ b) & 255] ^ (crc >>> 8)
  for (const b of data) crc = crcTable[(crc ^ b) & 255] ^ (crc >>> 8)
  const head = Buffer.alloc(8), end = Buffer.alloc(4)
  head.writeUInt32BE(data.length); t.copy(head, 4)
  end.writeUInt32BE((crc ^ 0xffffffff) >>> 0)
  return Buffer.concat([head, data, end])
}
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n))
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const rgb = hex => {
  hex = hex.replace('#', '')
  if (hex.length === 3) hex = [...hex].map(c => c + c).join('')
  return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16))
}
function noise(x, y, seed) {
  let n = Math.imul(x + seed * 13, 374761393) ^ Math.imul(y + seed * 31, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295
}
const W = 240, H = 66, S = 3, baseline = 13
// Asymmetric banks with rounded shoulders and distinct compressed footprints.
const shapes = [
  { left: 4, right: 76, peaks: [[.14,.35,.095],[.29,.70,.15],[.51,.26,.13],[.67,.52,.105],[.86,.24,.12]], height: 8.2, lip: 3.0, phase: 4 },
  { left: 7, right: 77, peaks: [[.13,.23,.13],[.33,.45,.12],[.51,.72,.17],[.78,.38,.11]], height: 8.7, lip: 3.7, phase: 15 },
  { left: 3, right: 74, peaks: [[.17,.57,.13],[.37,.27,.11],[.55,.60,.15],[.76,.38,.10],[.88,.19,.09]], height: 8.1, lip: 3.4, phase: 25 }
]
function envelope(x, v) {
  const u = (x - v.left) / (v.right - v.left)
  if (u <= 0 || u >= 1) return null
  const taper = Math.pow(Math.sin(Math.PI * u), .48)
  let humps = .44
  for (const [p, a, r] of v.peaks) humps += a * Math.exp(-(((u-p)/r)**2))
  const texture = .17 * Math.sin(x * 1.35 + v.phase) + .08 * Math.cos(x * 3.2)
  const top = baseline - Math.min(11, taper * (v.height * humps + texture))
  // A soft overhanging lip wraps over the control border; no straight cut.
  const sag = (.26 + .23 * Math.sin(x * .39 + v.phase) + .16 * Math.sin(x * .83)) * taper
  const bottom = baseline + taper * (v.lip * (.81 + .14 * Math.sin(x * .29 + v.phase)) + sag)
  return { top, bottom, taper }
}
for (const dark of [false, true]) {
  const light = rgb(dark ? colors.slate[300] : colors.white)
  const body = rgb(dark ? colors.slate[400] : colors.slate[100])
  const edge = rgb(dark ? colors.slate[600] : colors.slate[400])
  const shadow = rgb(dark ? colors.slate[950] : colors.slate[700])
  for (let variant = 0; variant < shapes.length; variant++) {
    const v = shapes[variant], raw = Buffer.alloc(H * (1 + 4 * W))
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = (x + .5) / S, Y = (y + .5) / S
      const e = envelope(X, v)
      if (!e) continue
      const idx = y * (1 + 4 * W) + 1 + x * 4
      const len = e.bottom - e.top
      let a = 0, c = [0, 0, 0]
      const coverage = clamp((Math.min((y + 1) / S, e.bottom) - Math.max(y / S, e.top)) * S)
      if (coverage > 0) {
        const f = clamp((Y - e.top) / Math.max(.1, len))
        const next = envelope(X + .35, v), prev = envelope(X - .35, v)
        const slope = clamp(((next?.top ?? e.top) - (prev?.top ?? e.top)) / .7, -1, 1)
        const dome = Math.sqrt(Math.max(0, 1 - ((f - .29) / .72) ** 2))
        const relief = .035 * Math.sin(X * 1.08 + Y * 1.3 + v.phase) + .025 * Math.cos(X * .71 - Y * 2.6)
        const illumination = clamp(dome * .74 + slope * .12 + relief)
        c = dark
          ? mix(mix(body, light, illumination * .70), edge, Math.pow(f, 2.5) * .85)
          : mix(mix(body, light, illumination * .85), edge, Math.pow(f, 2.9) * .62)
        const n = noise(x, y, v.phase)
        const grain = (n - .5) * (dark ? 16 : 21) + Math.sin(x * 1.73 + y * .79) * 2.5
        c = c.map(k => clamp(k + grain + (n > .991 && f < .52 ? (dark ? 7 : 18) : 0), 0, 255))
        a = coverage * .99
      } else if (Y >= e.bottom && Y < e.bottom + 1.65) {
        c = shadow
        a = (dark ? .56 : .30) * e.taper * Math.exp(-(((Y - e.bottom) / .68) ** 2))
      }
      for (let i = 0; i < 3; i++) raw[idx + i] = Math.round(c[i])
      raw[idx + 3] = Math.round(a * 255)
    }
    const ihdr = Buffer.alloc(13)
    ihdr.writeUInt32BE(W); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6
    const png = Buffer.concat([
      Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', ihdr),
      chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))
    ])
    fs.writeFileSync(path.join(dir, (dark ? 'dark' : 'light') + '-' + (variant + 1) + '.png'), png)
  }
}
console.log('Christmas bar snow textures rebuilt.')
