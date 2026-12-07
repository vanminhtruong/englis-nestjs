import type { SeasonalEvent } from './seasonalCalendar'

type EventId = SeasonalEvent['id']
type RGB = [number, number, number]
type Rect = { left: number; top: number; right: number; bottom: number; width: number; height: number }
type Run = { text: string; rect: Rect; style: CSSStyleDeclaration; size: number }
type Material = 'snow' | 'metal' | 'petal' | 'lotus' | 'bronze' | 'enamel' | 'star' | 'lantern' | 'ember' | 'ink' | 'blossom'
const materials: Record<EventId, Material> = {
  christmas: 'snow', newYear: 'metal', tet: 'blossom', womensDay: 'petal',
  vietnamWomensDay: 'lotus', hungKings: 'bronze', aprilMay: 'enamel',
  nationalDay: 'star', midAutumn: 'lantern', halloween: 'ember', teachersDay: 'ink',
}
const selector = 'h1,h2,h3,h4,h5,h6,[role="heading"],.page-title,.section-title,.card-title,.modal-title,.game-title,[data-seasonal-heading-live]'
const skip = 'svg,script,style,canvas,[aria-hidden="true"],.sr-only,[data-seasonal-heading-ignore]'
const keys = ['x', 'y', 'w', 'h', 'image'] as const
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const mix = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => v + (b[i]! - v) * t) as RGB
function noise(x: number, y: number, seed: number) {
  let n = Math.imul(x + seed * 13, 374761393) ^ Math.imul(y + seed * 31, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295
}
function hash(text: string) {
  let n = 2166136261
  for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619)
  return n >>> 0
}

function readRuns(el: HTMLElement, bounds: DOMRect): Run[] {
  const sx = bounds.width / el.offsetWidth || 1, sy = bounds.height / el.offsetHeight || 1
  const css = getComputedStyle(el)
  const originX = bounds.left + (parseFloat(css.borderLeftWidth) || 0) * sx
  const originY = bounds.top + (parseFloat(css.borderTopWidth) || 0) * sy
  const local = (r: DOMRect): Rect => ({
    left: (r.left - originX) / sx, top: (r.top - originY) / sy,
    right: (r.right - originX) / sx, bottom: (r.bottom - originY) / sy,
    width: r.width / sx, height: r.height / sy,
  })
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const range = document.createRange(), runs: Run[] = []
  let textNode: Node | null
  while ((textNode = walker.nextNode())) {
    const parent = textNode.parentElement, value = textNode.nodeValue ?? ''
    if (!parent || !value.trim() || parent.closest(skip)) continue
    // Do not draw nested headings twice.
    if (parent.closest(selector) !== el) continue
    const style = getComputedStyle(parent), size = parseFloat(style.fontSize)
    if (!size || style.display === 'none' || style.visibility !== 'visible') continue
    const start = value.search(/\S/u), end = value.trimEnd().length
    range.setStart(textNode, start); range.setEnd(textNode, end)
    const rects = Array.from(range.getClientRects()).filter(r => r.width > .1 && r.height > .1)
    const normalize = (s: string) => /pre|break-spaces/.test(style.whiteSpace) ? s : s.replace(/\s+/gu, ' ')
    const add = (s: string, r: DOMRect) => {
      let text = normalize(s).trim()
      if (style.textTransform === 'uppercase') text = text.toLocaleUpperCase()
      if (style.textTransform === 'lowercase') text = text.toLocaleLowerCase()
      if (style.textTransform === 'capitalize') text = text.replace(/(^|\s)(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase())
      if (text && r.width > .1 && r.height > .1) runs.push({ text, rect: local(r), style, size })
    }
    if (rects.length === 1) { add(value.slice(start, end), rects[0]!); continue }
    if (!rects.length) continue
    // Range geometry also preserves the actual wrapping of CJK and Vietnamese.
    let lineStart = start, lineTop: number | undefined, cursor = start
    for (const char of value.slice(start, end)) {
      const next = cursor + char.length
      range.setStart(textNode, cursor); range.setEnd(textNode, next)
      const rect = range.getBoundingClientRect()
      if (rect.width > .1 && rect.height > .1) {
        if (lineTop !== undefined && Math.abs(lineTop - rect.top) > size * .45) {
          range.setStart(textNode, lineStart); range.setEnd(textNode, cursor)
          add(value.slice(lineStart, cursor), range.getBoundingClientRect())
          lineStart = cursor
        }
        lineTop = rect.top
      }
      cursor = next
    }
    range.setStart(textNode, lineStart); range.setEnd(textNode, end)
    add(value.slice(lineStart, end), range.getBoundingClientRect())
  }
  return runs
}

function color(ctx: CanvasRenderingContext2D, style: CSSStyleDeclaration, name: string): RGB {
  ctx.clearRect(0, 0, 1, 1)
  ctx.fillStyle = style.getPropertyValue('--heading-material-' + name).trim()
  ctx.fillRect(0, 0, 1, 1)
  const data = ctx.getImageData(0, 0, 1, 1).data
  return [data[0]!, data[1]!, data[2]!]
}

function drawRun(ctx: CanvasRenderingContext2D, run: Run, left: number, top: number, dpr: number) {
  const { style, rect, text, size } = run
  ctx.save()
  ctx.scale(dpr, dpr)
  ctx.font = [style.fontStyle, style.fontWeight, size + 'px', style.fontFamily].join(' ')
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  ctx.direction = style.direction === 'rtl' ? 'rtl' : 'ltr'
  if ('letterSpacing' in ctx) ctx.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing
  if ('fontKerning' in ctx) ctx.fontKerning = style.fontKerning as CanvasFontKerning
  const metrics = ctx.measureText(text)
  const ascent = metrics.fontBoundingBoxAscent || size * .8
  const descent = metrics.fontBoundingBoxDescent || size * .2
  const baseline = rect.top - top + (rect.height - ascent - descent) * .5 + ascent
  const width = metrics.width || rect.width
  ctx.translate(rect.left - left, baseline)
  ctx.scale(rect.width / width, 1)
  ctx.fillStyle = '#fff'
  ctx.fillText(text, 0, 0)
  ctx.restore()
}

type SnowBand = {
  mask: Uint8ClampedArray; W: number; H: number; scale: number; depth: number
  dark: boolean; seed: number; light: RGB; body: RGB; edge: RGB; shadow: RGB
  rgba: (x: number, y: number, color: RGB, opacity: number) => void
}

/** Rasterize the union of soft ellipsoids resting on the real glyph silhouette.
 * Each lobe owns its entire rounded end, even when the adjacent glyph has a
 * different height. Work is confined to one column of temporary coverage;
 * there are no full-size per-lobe textures, filters or animation loops. */
function paintSnowBand({ mask, W, H, scale, depth, dark, seed, light, body, edge, shadow, rgba }: SnowBand) {
  const top = new Float32Array(W).fill(-1)
  let first = W, last = -1
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) {
      const ink = mask[(y * W + x) * 4 + 3]!
      // Include antialiased tips instead of requiring a fully opaque glyph pixel.
      if (ink < 76) continue
      top[x] = y + 1 - ink / 255
      first = Math.min(first, x); last = x
      break
    }
  }
  if (last < first) return
  const radius = new Float32Array(W), above = new Float32Array(W)
  const below = new Float32Array(W), slope = new Float32Array(W)
  const baseRadius = Math.max(.5, depth * (dark ? .67 : .58) + .25)
  const reach = Math.ceil(baseRadius + 1)
  const span = Math.max(1, Math.min(4, Math.round(depth * .25)))
  for (let x = first; x <= last; x++) {
    const t = top[x]!
    if (t < 0) continue
    // A steep slant needs a narrower lobe; an exposed tip keeps the full cap.
    // Ignore unrelated heights across a break (e.g. a V arm or an accent).
    const a = x >= span ? top[x - span]! : -1
    const b = x + span < W ? top[x + span]! : -1
    const limit = Math.max(2.5, depth * .85, span * 2.8)
    const left = a >= 0 && Math.abs(a - t) <= limit
    const right = b >= 0 && Math.abs(b - t) <= limit
    const incline = left && right ? (b - a) / (span * 2) : right ? (b - t) / span : left ? (t - a) / span : 0
    slope[x] = clamp(incline, -1, 1)
    // Gravity retains more snow on horizontal shelves and upper tips than
    // on steep glyph faces. A crest gets a complete rounded lobe; a sloping
    // face carries a progressively thinner coating, not a tall white slab.
    const upNormal = 1 / Math.sqrt(1 + incline * incline)
    const crest = (!left || a >= t - .5) && (!right || b >= t - .5)
    const retention = crest ? 1 : .38 + .62 * upNormal
    radius[x] = baseRadius * (crest ? 1 : .35 + .65 * upNormal)
    const wave = .86 + .18 * Math.sin(x / (scale * .18) + seed % 7) + .12 * Math.sin(x / (scale * .06) + seed % 13)
    const drift = dark ? 1 + .21 * Math.sin(x / (scale * .105) + seed % 17) + .10 * Math.sin(x / (scale * .034)) : 1
    const thickness = depth * clamp(wave * drift, .62, 1.24) * retention
    above[x] = thickness * (dark ? .98 : .8)
    below[x] = thickness * (dark ? .72 : .54)
  }
  const cover = new Float32Array(H), shade = new Float32Array(H)
  for (let x = Math.max(0, first - reach); x <= Math.min(W - 1, last + reach); x++) {
    let lo = H, hi = -1
    // True 2D union, rather than min/max envelopes across discontinuous strokes.
    for (let sx = Math.max(first, x - reach); sx <= Math.min(last, x + reach); sx++) {
      const t = top[sx]!, r = radius[sx]!
      if (t < 0 || r <= 0) continue
      const dx = x - sx
      const from = Math.max(dx - .5, -r), to = Math.min(dx + .5, r)
      const side = to - from
      if (side <= 0) continue
      const u = (from + to) * .5 / r
      const round = Math.sqrt(Math.max(0, 1 - u * u))
      // The lip drops gently under gravity and shrinks to a smooth point.
      const sag = depth * .13 * u * u
      const a = t - above[sx]! * round + sag
      const b = t + below[sx]! * round + sag
      const start = Math.max(0, Math.floor(a)), end = Math.min(H - 1, Math.ceil(b) - 1)
      if (end < start) continue
      lo = Math.min(lo, start); hi = Math.max(hi, end)
      for (let y = start; y <= end; y++) {
        const c = clamp(Math.min(y + 1, b) - Math.max(y, a), 0, 1) * side
        if (c > cover[y]!) { cover[y] = c; shade[y] = slope[sx]! }
      }
    }
    if (hi < lo) continue
    // Shade each connected vertical section independently; a gap stays a gap.
    let y = lo
    while (y <= hi) {
      if (cover[y]! <= .002) { y++; continue }
      const start = y
      while (y <= hi && cover[y]! > .002) y++
      const end = y - 1
      const length = Math.max(1, end - start + 1)
      const contactFalloff = Math.max(.5, depth * .85)
      for (let sy = end; sy < Math.min(H, end + depth * .7 + 1); sy++) {
        if (cover[sy]! > .25) continue
        const ink = mask[(sy * W + x) * 4 + 3]! / 255
        const falloff = Math.max(0, 1 - (sy - end) / contactFalloff)
        rgba(x, sy, shadow, ink * (dark ? .76 : .43) * falloff * falloff * (1 - cover[sy]!))
      }
      for (let py = start; py <= end; py++) {
        const v = clamp((py + .5 - start) / length, 0, 1)
        const grain = noise(x, py, seed)
        let rgb: RGB
        if (dark) {
          const dome = Math.sqrt(Math.max(0, 1 - ((v - .30) / .68) ** 2))
          const diffuse = clamp(dome * .70 + shade[py]! * .12, 0, 1)
          rgb = mix(body, light, diffuse * .72)
          rgb = mix(rgb, edge, Math.pow(v, 2.4) * .88)
          const fine = (grain - .5) * 16 + Math.sin(x * 1.73 + py * .79) * 2.5
          rgb = rgb.map(c => clamp(c + fine + (grain > .992 && v < .48 ? 7 : 0), 0, 255)) as RGB
          if (v < .18) rgb = mix(rgb, light, .12)
        } else {
          rgb = v < .52 ? mix(light, body, v * .65) : mix(body, edge, (v - .52) * 1.55)
          const relief = .055 * Math.sin(x * .72 + py * .39) + .10 * (grain - .5)
          rgb = rgb.map(c => clamp(c + relief * 255 + (grain > .985 ? 25 : 0), 0, 255)) as RGB
          if (v < .16) rgb = mix(rgb, light, .35)
          if (v > .86) rgb = mix(rgb, edge, .25)
        }
        rgba(x, py, rgb, cover[py]! * .99)
      }
    }
    cover.fill(0, lo, hi + 1)
  }
}

function paint(el: HTMLElement, event: EventId): { url: string; x: number; y: number; w: number; h: number } | undefined {
  const bounds = el.getBoundingClientRect()
  if (!el.offsetWidth || !el.offsetHeight || !bounds.width || !bounds.height) return
  const style = getComputedStyle(el)
  if (style.display === 'contents' || style.visibility !== 'visible') return
  const runs = readRuns(el, bounds)
  if (!runs.length) return
  // Bound the bitmap to the actual text rather than the whole heading container.
  const font = Math.max(...runs.map(r => r.size))
  const pad = Math.ceil(font * .25 + 4)
  const x = Math.floor(Math.min(...runs.map(r => r.rect.left)) - pad)
  const y = Math.floor(Math.min(...runs.map(r => r.rect.top)) - pad)
  const right = Math.ceil(Math.max(...runs.map(r => r.rect.right)) + pad)
  const bottom = Math.ceil(Math.max(...runs.map(r => r.rect.bottom)) + pad)
  const w = right - x, h = bottom - y
  if (w <= 0 || h <= 0 || w * h > 300000) return
  const dpr = Math.min(Math.max(window.devicePixelRatio || 1, event === 'christmas' ? 2 : 1), 3, Math.sqrt(700000 / (w * h)))
  const mask = document.createElement('canvas')
  mask.width = Math.ceil(w * dpr); mask.height = Math.ceil(h * dpr)
  const ctx = mask.getContext('2d', { willReadFrequently: true })
  if (!ctx) return
  const W = mask.width, H = mask.height
  const light = color(ctx, style, 'light'), body = color(ctx, style, 'body')
  const edge = color(ctx, style, 'edge'), shadow = color(ctx, style, 'shadow')
  ctx.clearRect(0, 0, W, H)
  for (const run of runs) drawRun(ctx, run, x, y, dpr)
  const alpha = ctx.getImageData(0, 0, W, H).data
  const output = ctx.createImageData(W, H), pixels = output.data
  // A fixed seed keeps the existing snow grains stable as the next character arrives.
  const material = materials[event], seed = hash((el.dataset.seasonalHeadingLive ?? runs.map(r => r.text).join('|')) + event)
  const dark = !!el.closest('.dark') || document.documentElement.classList.contains('dark')
  const rgba = (px: number, py: number, rgb: RGB, opacity: number) => {
    if (px < 0 || py < 0 || px >= W || py >= H || opacity <= 0) return
    const i = (py * W + px) * 4
    const old = pixels[i + 3]! / 255, a = clamp(opacity, 0, 1), total = a + old * (1 - a)
    for (let c = 0; c < 3; c++) pixels[i + c] = (rgb[c]! * a + pixels[i + c]! * old * (1 - a)) / total
    pixels[i + 3] = total * 255
  }
  // Identify exposed upward-facing glyph edges on each actual line independently.
  const snow = material === 'snow'
  type Band = { lo: number; hi: number; size: number; ranges: [number, number][]; runs: Run[] }
  const lines: Band[] = []
  for (const run of runs) {
    const lo = Math.max(0, Math.floor((run.rect.top - y) * dpr))
    const hi = Math.min(H, Math.ceil((run.rect.bottom - y) * dpr))
    const range: [number, number] = [
      Math.max(0, Math.floor((run.rect.left - x) * dpr)),
      Math.min(W, Math.ceil((run.rect.right - x) * dpr)),
    ]
    // Mixed-size titles must not inherit the thick snow cap of their largest span.
    const band = lines.find(l => Math.abs(l.lo - lo) < run.size * dpr * .45 &&
      (!snow || Math.abs(l.size - run.size) < .1))
    if (band) {
      band.lo = Math.min(band.lo, lo); band.hi = Math.max(band.hi, hi)
      band.size = Math.max(band.size, run.size); band.ranges.push(range); band.runs.push(run)
    } else lines.push({ lo, hi, size: run.size, ranges: [range], runs: [run] })
  }
  const columnsFor = (line: Band) => {
    const columns = new Uint8Array(W)
    if (!snow) { columns.fill(1); return columns }
    for (const [from, to] of line.ranges) columns.fill(1, from, to)
    return columns
  }
  for (const line of lines) {
    const scale = line.size * dpr
    // Small labels get a dusting; hero headings retain the full sculpted snow.
    // Smoothly scale the fraction of the glyph height, not a fixed CSS-pixel floor.
    const tSize = clamp((line.size - 14) / 32, 0, 1)
    const blend = tSize * tSize * (3 - 2 * tSize)
    const snowRatio = dark ? .045 + .10 * blend : .038 + .057 * blend
    const depth = snow ? Math.max(.25, scale * snowRatio) : Math.max(dpr * 1.15, scale * .065)
    if (snow) {
      // A range measures text advance, not actual ink. Use the entire raster
      // silhouette, including overhanging tips and accents. Separate bands
      // prevent big letters from thickening nearby small letters.
      let bandMask = alpha
      if (lines.length > 1) {
        ctx.clearRect(0, 0, W, H)
        for (const run of line.runs) drawRun(ctx, run, x, y, dpr)
        bandMask = ctx.getImageData(0, 0, W, H).data
      }
      paintSnowBand({ mask: bandMask, W, H, scale, depth, dark, seed, light, body, edge, shadow, rgba })
      continue
    }
    const columns = columnsFor(line)
    const topEdge = new Int32Array(W).fill(-1)
    for (let px = 0; px < W; px++) {
      if (!columns[px]) continue
      for (let py = line.lo; py < line.hi; py++) {
        if (alpha[(py * W + px) * 4 + 3]! > 136) { topEdge[px] = py; break }
      }
    }
    const upper = new Float32Array(W).fill(Infinity)
    const lower = new Float32Array(W).fill(-Infinity)
    const overhang = Math.ceil(depth * .35)
    for (let px = 0; px < W; px++) {
      const t = topEdge[px]!
      if (t < 0) continue
      const wave = .86 + .18 * Math.sin(px / (scale * .18) + seed % 7) + .12 * Math.sin(px / (scale * .06) + seed % 13)
      const thickness = depth * wave * .85
      for (let dx = -overhang; dx <= overhang; dx++) {
        const at = px + dx
        if (at < 0 || at >= W) continue
        if (topEdge[at]! >= 0 && Math.abs(topEdge[at]! - t) > depth * 2.4) continue
        const round = Math.sqrt(Math.max(0, 1 - (dx / (overhang + .5)) ** 2))
        if (!round) continue
        upper[at] = Math.min(upper[at]!, t - thickness * .8 * round)
        lower[at] = Math.max(lower[at]!, t + thickness * .54 * round)
      }
    }
    for (let px = 0; px < W; px++) {
      const a = upper[px]!, b = lower[px]!
      if (!Number.isFinite(a) || b <= a) continue
      const len = b - a
      for (let py = Math.max(0, Math.floor(b - dpr)); py < Math.min(H, b + depth * .7); py++) {
        const coverage = alpha[(py * W + px) * 4 + 3]! / 255
        const falloff = Math.max(0, 1 - Math.abs(py - b) / (depth * .75 + 1))
        rgba(px, py, shadow, coverage * (dark ? .76 : .43) * falloff * falloff)
      }
      for (let py = Math.max(0, Math.floor(a)); py < Math.min(H, Math.ceil(b) + 1); py++) {
        const cover = clamp(Math.min(py + 1, b) - Math.max(py, a), 0, 1)
        const v = clamp((py + .5 - a) / len, 0, 1)
        const grain = noise(px, py, seed)
        let rgb = v < .52 ? mix(light, body, v * .65) : mix(body, edge, (v - .52) * 1.55)
        const metallic = material === 'metal' || material === 'bronze' || material === 'star'
        const shine = metallic ? .22 * Math.max(0, Math.sin(px * .23 + py * .78)) : .035
        rgb = mix(rgb, light, shine * (1 - v) + (grain > .97 ? .25 : 0))
        if (material === 'ember' && v > .6) rgb = mix(rgb, edge, .2)
        if (material === 'ink') rgb = mix(rgb, edge, .1 * grain)
        rgba(px, py, rgb, cover * .96)
      }
    }
  }
  ctx.putImageData(output, 0, 0)
  // Distinct static material details, drawn once. No particles, filters or RAF
  // animations per heading. Tiny details scale with the actual font size.
  for (const line of lines) {
    const size = line.size * dpr
    if (size < 16 || (snow && line.size < 18)) continue
    const columns = columnsFor(line)
    let last = -Infinity
    for (let px = 2; px < W - 2; px++) {
      if (!columns[px] || px - last < size * .55 || noise(px, line.lo, seed) < .91) continue
      let py = line.lo
      while (py < line.hi && alpha[(py * W + px) * 4 + 3]! < 150) py++
      if (py === line.hi || px < size * .15 || px > W - size * .15) continue
      last = px
      const r = snow ? Math.min(size * .045, 5 * dpr) : clamp(size * .055, dpr, 5 * dpr)
      const cy = py - r * .75
      ctx.save(); ctx.translate(px, cy)
      if (material === 'petal' || material === 'lotus' || material === 'blossom') {
        const count = material === 'lotus' ? 3 : material === 'blossom' ? 5 : 2
        const radius = r * 1.25
        for (let k = 0; k < count; k++) {
          ctx.save(); ctx.rotate((k - (count - 1) / 2) * .65)
          const g = ctx.createLinearGradient(0, -radius * 2, 0, 0)
          g.addColorStop(0, 'rgb(' + light.join(',') + ')')
          g.addColorStop(1, 'rgb(' + body.join(',') + ')')
          ctx.fillStyle = g
          ctx.beginPath(); ctx.ellipse(0, -radius * .8, radius * .62, radius * 1.12, -.12, 0, Math.PI * 2); ctx.fill()
          ctx.restore()
        }
      } else if (material === 'star' || material === 'metal') {
        ctx.fillStyle = 'rgb(' + light.join(',') + ')'
        const points = material === 'star' ? 10 : 8
        ctx.beginPath()
        for (let k = 0; k < points; k++) {
          const angle = k * Math.PI * 2 / points - Math.PI / 2
          const length = k % 2 ? r * .32 : r * 1.5
          if (k === 0) ctx.moveTo(Math.cos(angle) * length, Math.sin(angle) * length)
          else ctx.lineTo(Math.cos(angle) * length, Math.sin(angle) * length)
        }
        ctx.closePath(); ctx.fill()
      } else if (snow) {
        // Fine ice crystals reflecting the upper light. Night reflections
        // use the same muted material palette, not self-luminous white.
        ctx.fillStyle = 'rgba(' + light.join(',') + ',' + (dark ? .62 : .9) + ')'
        // Never place a crystal beyond the actual rounded bank.
        const iy = Math.max(0, Math.min(H - 1, Math.round(cy - r * .45)))
        if (pixels[(iy * W + px) * 4 + 3]! > 205) {
          ctx.beginPath(); ctx.arc(0, -r * .45, Math.max(.45, r * (dark ? .26 : .48)), 0, Math.PI * 2); ctx.fill()
        }
      } else if (material === 'ember' || material === 'lantern') {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.6)
        g.addColorStop(0, 'rgb(' + light.join(',') + ')')
        g.addColorStop(.45, 'rgba(' + body.join(',') + ',.9)')
        g.addColorStop(1, 'rgba(' + edge.join(',') + ',0)')
        ctx.fillStyle = g; ctx.fillRect(-r * 2, -r * 2, r * 4, r * 4)
      } else {
        ctx.fillStyle = 'rgba(' + light.join(',') + ',.85)'
        ctx.fillRect(-r * .6, -r * .4, r * 1.2, Math.max(1, r * .38))
      }
      ctx.restore()
    }
  }
  return { url: mask.toDataURL('image/png'), x, y, w, h }
}

function clear(el: HTMLElement) {
  delete el.dataset.seasonalHeadingArt
  delete el.dataset.seasonalHeadingAnchor
  for (const key of keys) el.style.removeProperty('--heading-art-' + key)
}
type Art = NonNullable<ReturnType<typeof paint>>
type State = {
  visible: boolean; dirty: boolean; next: number; signature?: string
  live?: { cache: Map<string, Art>; bytes: number; applied?: string }
}
function liveKey(el: HTMLElement) {
  const style = getComputedStyle(el)
  return JSON.stringify([
    el.dataset.seasonalHeadingLive, el.textContent,
    !!el.querySelector('[data-seasonal-typing-caret]'),
    el.offsetWidth, el.offsetHeight, window.devicePixelRatio,
    style.font, style.lineHeight, style.letterSpacing, style.fontKerning,
    style.textAlign, style.direction,
    ...['light', 'body', 'edge', 'shadow'].map(name => style.getPropertyValue('--heading-material-' + name)),
    document.documentElement.classList.contains('dark'),
  ])
}

/** One observer set per active event; existing headings remain owned by Vue.
 * No DOM children are injected, no text is copied into accessibility trees, and
 * no animation or paint work is scheduled while an already painted title scrolls. */
export function mountSeasonalHeadingArt(event: EventId) {
  const states = new Map<HTMLElement, State>(), pending = new Set<HTMLElement>()
  let stopped = false, timer = 0
  function applyArt(el: HTMLElement, art: Art | undefined) {
    if (!art) { clear(el); return }
    if (getComputedStyle(el).position === 'static') el.dataset.seasonalHeadingAnchor = ''
    el.style.setProperty('--heading-art-x', art.x + 'px')
    el.style.setProperty('--heading-art-y', art.y + 'px')
    el.style.setProperty('--heading-art-w', art.w + 'px')
    el.style.setProperty('--heading-art-h', art.h + 'px')
    el.style.setProperty('--heading-art-image', 'url("' + art.url + '")')
    el.dataset.seasonalHeadingArt = materials[event]
  }
  function paintLive(el: HTMLElement, state: State) {
    const live = state.live!
    state.dirty = false
    if (!el.isConnected || !el.textContent?.trim()) {
      live.applied = undefined
      clear(el)
      return
    }
    try {
      const key = liveKey(el)
      if (live.applied === key && el.hasAttribute('data-seasonal-heading-art')) return
      let art = live.cache.get(key)
      if (art) {
        live.cache.delete(key); live.cache.set(key, art)
      } else {
        art = paint(el, event)
        if (art && art.url.length <= 3_000_000) {
          live.cache.set(key, art); live.bytes += art.url.length
          // Cache the repeated typing/deletion states, bounded per line.
          while (live.cache.size > 48 || live.bytes > 3_000_000) {
            const oldest = live.cache.keys().next().value
            if (oldest === undefined) break
            live.bytes -= live.cache.get(oldest)!.url.length
            live.cache.delete(oldest)
          }
        }
      }
      applyArt(el, art)
      live.applied = art ? key : undefined
    } catch { live.applied = undefined; clear(el) }
  }
  const enqueue = (el: HTMLElement) => {
    const state = states.get(el)
    if (!state?.visible || !state.dirty) return
    // Only the two explicitly marked hero lines bypass the text debounce.
    // Update in the mutation/resize callback, before the browser paints.
    if (state.live) { paintLive(el, state); return }
    pending.add(el)
    if (!timer) timer = window.setTimeout(flush, 16)
  }
  function flush() {
    timer = 0
    if (stopped) return
    const start = performance.now()
    for (const el of pending) {
      const state = states.get(el)
      if (!state || !el.isConnected || !state.visible) { pending.delete(el); continue }
      if (state.next > performance.now()) continue
      pending.delete(el); state.dirty = false
      try {
        // Ordinary headings still coalesce text/layout changes.
        applyArt(el, paint(el, event))
      } catch { clear(el) }
      // Yield after each bounded paint rather than block a vocabulary list.
      if (performance.now() - start >= 4) break
    }
    if (pending.size) timer = window.setTimeout(flush, 32)
  }
  function liveClear(el: HTMLElement, state: State) {
    if (state.live) state.live.applied = undefined
    clear(el)
  }
  const dirty = (el: HTMLElement, debounce = false) => {
    const state = states.get(el)
    if (!state) return
    state.dirty = true
    if (state.live) {
      if (!state.visible) { liveClear(el, state); return }
      enqueue(el)
      return
    }
    if (debounce) {
      state.next = performance.now() + 180
      // Don't leave yesterday's glyph silhouette on changing text.
      delete el.dataset.seasonalHeadingArt
    }
    enqueue(el)
  }
  const intersection = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const el = entry.target as HTMLElement, state = states.get(el)
      if (!state) continue
      state.visible = entry.isIntersecting
      if (state.visible) enqueue(el)
      else pending.delete(el)
    }
  }, { rootMargin: '100px 0px', threshold: 0 })
  const resize = new ResizeObserver(entries => {
    for (const entry of entries) {
      const el = entry.target as HTMLElement, state = states.get(el)
      if (!state) continue
      const box = entry.borderBoxSize?.[0]
      const signature = (box?.inlineSize ?? entry.contentRect.width) + ':' + (box?.blockSize ?? entry.contentRect.height)
      if (state.signature !== signature) { state.signature = signature; dirty(el) }
    }
  })
  const add = (el: Element) => {
    if (!(el instanceof HTMLElement) || states.has(el) || el.closest(skip) ||
        el.hasAttribute('data-seasonal-heading-live-container')) return
    const live = el.hasAttribute('data-seasonal-heading-live')
    states.set(el, { visible: false, dirty: true, next: 0,
      ...(live ? { live: { cache: new Map<string, Art>(), bytes: 0 } } : {}) })
    intersection.observe(el); resize.observe(el)
  }
  const scan = (node: Element) => {
    if (node.matches(selector)) add(node)
    node.querySelectorAll(selector).forEach(add)
  }
  const remove = (el: HTMLElement) => {
    intersection.unobserve(el); resize.unobserve(el); pending.delete(el); states.delete(el); clear(el)
  }
  const invalidate = () => { for (const el of states.keys()) dirty(el) }
  const observer = new MutationObserver(records => {
    let removed = false
    const liveChanged = new Set<HTMLElement>()
    for (const record of records) {
      if (record.type === 'attributes') {
        const target = record.target as HTMLElement
        if (target === document.documentElement || target === document.body) invalidate()
        else if (states.get(target)?.live) liveChanged.add(target)
        else if (states.has(target)) dirty(target)
        continue
      }
      const parent = record.target instanceof Element ? record.target : record.target.parentElement
      const heading = parent?.closest(selector)
      if (heading instanceof HTMLElement) {
        if (states.get(heading)?.live) liveChanged.add(heading)
        else dirty(heading, true)
      }
      if (record.type === 'childList') {
        for (const node of record.addedNodes) if (node instanceof Element) scan(node)
        if (record.removedNodes.length) removed = true
      }
    }
    if (removed) for (const el of states.keys()) if (!el.isConnected) remove(el)
    for (const el of liveChanged) dirty(el)
  })
  scan(document.body)
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'data-seasonal-heading-live'] })
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  window.addEventListener('resize', invalidate, { passive: true })
  const fontsChanged = () => {
    for (const state of states.values()) if (state.live) {
      state.live.cache.clear(); state.live.bytes = 0; state.live.applied = undefined
    }
    invalidate()
  }
  document.fonts?.addEventListener('loadingdone', fontsChanged)
  void document.fonts?.ready.then(() => { if (!stopped) fontsChanged() })
  return () => {
    stopped = true; window.clearTimeout(timer)
    observer.disconnect(); intersection.disconnect(); resize.disconnect()
    window.removeEventListener('resize', invalidate)
    document.fonts?.removeEventListener('loadingdone', fontsChanged)
    for (const el of states.keys()) clear(el)
    states.clear(); pending.clear()
  }
}
