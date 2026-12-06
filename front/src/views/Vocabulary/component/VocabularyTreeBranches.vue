<template>
  <svg ref="art" class="diagram-art" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="woodId" x1="0%" x2="100%">
        <stop offset="0%" class="wood-shadow" />
        <stop offset="34%" class="wood-lit" />
        <stop offset="60%" class="wood-core" />
        <stop offset="100%" class="wood-shadow" />
      </linearGradient>
      <linearGradient :id="leafId" x1="15%" x2="86%" y1="10%" y2="90%">
        <stop offset="0%" class="leaf-lit" />
        <stop offset="55%" class="leaf-core" />
        <stop offset="100%" class="wood-shadow" />
      </linearGradient>
    </defs>
    <path class="tree-wood" :fill="'url(#' + woodId + ')'" :d="drawing.trunk" />
    <path class="tree-roots-art" :d="drawing.roots" />
    <path class="tree-limbs-art" :d="drawing.limbs" />
    <path class="tree-grain" :d="drawing.grain" />
    <path class="tree-scar" :d="drawing.scars" />
    <path v-for="(twig, i) in drawing.twigs" :key="i" class="tree-twig" :d="twig" />
    <path class="tree-blade" :fill="'url(#' + leafId + ')'" :d="drawing.leaves" />
    <path class="tree-vein" :d="drawing.veins" />
  </svg>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'

const props = defineProps<{ revision: string }>()
const woodId = useId() + '-wood'
const leafId = useId() + '-leaves'
type Point = { x: number; y: number }
type Box = Point & { w: number; h: number }
type Branch = { heading: Box; rows: Box[] }
type Geometry = { x: number; base: number; crown: number; narrow: boolean; branches: Branch[] }
const empty = () => ({ trunk:'', roots:'', limbs:'', grain:'', scars:'', leaves:'', veins:'', twigs:[] as string[] })
const art = ref<SVGSVGElement>()
const drawing = shallowRef(empty())
const observed = new Set<HTMLElement>()
let observer: ResizeObserver | undefined
let plot: HTMLElement | undefined
let marker: HTMLElement | undefined
let list: HTMLElement | undefined
let groups: Array<{ heading: HTMLElement; rows: HTMLElement[] }> = []
let frame = 0
let previousGeometry = ''
let previousStem = ''
let cachedStem: Pick<ReturnType<typeof empty>, 'trunk' | 'roots' | 'grain' | 'scars'> | undefined

const round = (v: number) => Math.round(v*100)/100
const xy = (x: number, y: number) => round(x) + ' ' + round(y)
const stemAt = (x: number, crown: number, narrow: boolean) => ({
  center(y: number) {
    const depth = Math.max(0, y-crown)
    const weight = Math.min(1, depth/44)
    return x + (narrow ? 2.6 : 5.8) * weight * (.83*Math.sin(depth/53) + .17*Math.sin(depth/17))
  },
  half(y: number) {
    const depth = Math.max(0, y-crown)
    return .8 + (narrow ? 3.7 : 4.9)*(1-Math.exp(-depth/42)) + .33*Math.sin(depth/19)
  },
})

function makeStem(x: number, base: number, crown: number, stem: ReturnType<typeof stemAt>) {
  const foot = Math.max(crown+8, base-23)
  const left: string[] = [], right: string[] = []
  const grain: string[] = [], scars: string[] = [], roots: string[] = []
  const add = (y: number) => {
    const center = stem.center(y), half = stem.half(y)
    left.push(xy(center-half,y)); right.push(xy(center+half,y))
  }
  for (let y = crown; y < foot; y += 12) add(y)
  add(foot)
  const lower = stem.center(foot)
  const trunk = 'M ' + left.join(' L ') + ' Q ' + xy(lower-7,base-5) + ' ' + xy(x-17,base+2) +
    ' Q ' + xy(x-7,base+1) + ' ' + xy(x-2,base+5) + ' L ' + xy(x+3,base+5) +
    ' Q ' + xy(x+8,base) + ' ' + xy(x+17,base+1) + ' Q ' + xy(lower+7,base-6) + ' ' + right.reverse().join(' L ') + ' Z'
  for (const [direction,length,drop] of [[-1,28,6], [1,25,3], [-1,17,10], [1,13,9]] as const) {
    roots.push('M ' + xy(lower+direction*2,base-15) + ' Q ' + xy(x+direction*8,base+drop-3) + ' ' +
      xy(x+direction*length,base+drop) + ' Q ' + xy(x+direction*9,base+drop+1) + ' ' + xy(lower,base-6) + ' Z')
  }
  // Texture is tied to depth from the crown, not overall tree height.
  for (let y = crown+18, i = 0; y+13 < foot; y += 20, i++) {
    const side = i%3 === 1 ? 1 : -1
    grain.push('M ' + xy(stem.center(y)+side*1.2,y) + ' Q ' + xy(stem.center(y+7)+side*3,y+7) +
      ' ' + xy(stem.center(y+13)+side*1.8,y+13))
    if (i%5 === 2) {
      const cx = stem.center(y)+.5
      scars.push('M ' + xy(cx,y) + ' Q ' + xy(cx+3.5,y+4) + ' ' + xy(cx-.4,y+8) +
        ' Q ' + xy(cx-3.3,y+4) + ' ' + xy(cx,y) + ' M ' + xy(cx-.3,y+2) +
        ' Q ' + xy(cx+1.2,y+4.5) + ' ' + xy(cx-.6,y+6))
    }
  }
  return { trunk, roots:roots.join(' '), grain:grain.join(' '), scars:scars.join(' ') }
}

function makeDrawing(geo: Geometry) {
  const { x, base, crown, narrow, branches } = geo
  const stem = stemAt(x,crown,narrow)
  const stemKey = [x,base,crown,narrow].join('/')
  if (!cachedStem || stemKey !== previousStem) {
    cachedStem = makeStem(x,base,crown,stem)
    previousStem = stemKey
  }
  const limbs: string[] = [], twigs: string[] = [], leafShapes: string[] = [], veins: string[] = []
  function leaf(px: number, py: number, angle: number, size: number) {
    const dx = Math.cos(angle)*size, dy = Math.sin(angle)*size
    const point = (u: number, v: number) => xy(px+dx*u-dy*v,py+dy*u+dx*v)
    leafShapes.push('M ' + point(0,0) + ' C ' + point(.23,-.33) + ' ' + point(.66,-.29) + ' ' + point(1,0) +
      ' C ' + point(.69,.24) + ' ' + point(.27,.28) + ' ' + point(0,0) + ' Z')
    veins.push('M ' + point(.05,0) + ' Q ' + point(.42,-.024) + ' ' + point(.84,0))
  }
  leaf(x,crown+13,-2.37,13); leaf(x,crown+7,-.95,14); leaf(x,crown+3,-1.43,9)
  for (const [index,branch] of branches.entries()) {
    const { heading, rows } = branch
    const side = heading.x+heading.w/2 < x ? -1 : 1
    const tip = side < 0 ? heading.x+heading.w : heading.x
    const y = heading.y+heading.h/2
    const originY = y+Math.min(24,Math.abs(tip-x)*.35)
    const origin = stem.center(originY)
    const spread = tip-origin
    const fork = origin+spread*.54
    const forkY = y+(originY-y)*.48
    limbs.push('M ' + xy(origin-side*2,originY+4) + ' C ' + xy(origin+spread*.26,originY-1) + ' ' +
      xy(fork,y-4) + ' ' + xy(tip,y-1) + ' C ' + xy(fork,y+3) + ' ' +
      xy(origin+spread*.31,originY+7) + ' ' + xy(origin-side*2,originY+7) + ' Z')
    // Alternate short spurs so opposite branches aren't mirrored copies.
    const spurX = origin+spread*(index%2 ? .72 : .64), rise = 10+index%3*3
    limbs.push('M ' + xy(fork,forkY) + ' Q ' + xy(spurX,y-2) + ' ' + xy(spurX+side*4,y-rise) +
      ' Q ' + xy(spurX-1,y) + ' ' + xy(fork+side,forkY+2) + ' Z')
    leaf(spurX+side*4,y-rise,side < 0 ? -2.28 : -.82,narrow ? 8 : 12)
    if (!narrow) leaf(spurX+side,y-rise+4,side < 0 ? -.88 : -2.3,9)
    const last = rows[rows.length-1]
    if (!last) continue
    const startY = forkY, endY = last.y+last.h/2
    const run = endY-startY, endX = tip-side*5
    const k = Math.abs(run) > 1 ? run : 1
    const x1 = fork+(endX-fork)*.16, x2 = endX+side*4
    const y1 = startY+run/3, y2 = startY+run*2/3
    const spine = (t: number) => (1-t)**3*fork + 3*(1-t)**2*t*x1 + 3*(1-t)*t*t*x2 + t**3*endX
    limbs.push('M ' + xy(fork,startY) + ' C ' + xy(x1,y1) + ' ' + xy(x2,y2) + ' ' + xy(endX,endY) +
      ' C ' + xy(x2-side*2,y2) + ' ' + xy(x1-side*3,y1) + ' ' + xy(fork-side*2,startY+1) + ' Z')
    for (const [i,row] of rows.entries()) {
      const yRow = row.y+row.h/2, end = side < 0 ? row.x+row.w : row.x
      const t = Math.max(0,Math.min(1,(yRow-startY)/k-.055))
      const ax = spine(t), ay = startY+run*t
      const mx = ax+(end-ax)*.55
      twigs.push('M ' + xy(ax,ay) + ' Q ' + xy(mx,yRow-4) + ' ' + xy(end,yRow))
      leaf(mx,yRow-2,side < 0 ? -2.15-i%2*.33 : -.7-i%2*.3,narrow ? 6.5 : 9+i%3)
      if (!narrow && i%2 === 0) leaf(mx-side*3,yRow-1,side < 0 ? 2.55 : .62,7)
    }
  }
  return { ...(cachedStem ?? makeStem(x,base,crown,stem)), limbs:limbs.join(' '), twigs, leaves:leafShapes.join(' '), veins:veins.join(' ') }
}

function paint() {
  frame = 0
  if (!plot || !marker || !list || !plot.clientWidth) return
  const offsets = new Map<HTMLElement, Point>()
  const offset = (node: HTMLElement): Point => {
    if (node === plot) return {x:0,y:0}
    const previous = offsets.get(node)
    if (previous) return previous
    const parent = node.offsetParent
    const relative = parent instanceof HTMLElement ? offset(parent) : {x:0,y:0}
    const next = { x:relative.x+node.offsetLeft, y:relative.y+node.offsetTop }
    offsets.set(node,next)
    return next
  }
  const measure = (node: HTMLElement): Box => ({ ...offset(node), w:node.offsetWidth, h:node.offsetHeight })
  const root = measure(marker)
  const narrow = getComputedStyle(plot).getPropertyValue('--diagram-single').trim() === '1'
  const geo: Geometry = {
    x:narrow ? root.x+13 : root.x+root.w/2, base:root.y+2,
    crown:Math.max(15,offset(list).y-(narrow ? 16 : 34)), narrow,
    branches:groups.map(group => ({ heading:measure(group.heading), rows:group.rows.map(measure).filter(row => row.h > 0) })),
  }
  const key = JSON.stringify(geo)
  if (key === previousGeometry) return
  previousGeometry = key
  drawing.value = makeDrawing(geo)
}
function schedule() { if (!frame) frame = requestAnimationFrame(paint) }
function track() {
  plot = art.value?.parentElement ?? undefined
  marker = plot?.querySelector<HTMLElement>('.diagram-root') ?? undefined
  list = plot?.querySelector<HTMLElement>('.tree-roots') ?? undefined
  if (!plot || !marker || !list || !observer) return
  groups = [...list.querySelectorAll<HTMLElement>(':scope > .tree-branch')].flatMap(branch => {
    const heading = branch.querySelector<HTMLElement>('.tree-node-content')
    if (!heading) return []
    const rows = branch.dataset.open === 'true' || branch.hasAttribute('data-closing')
      ? [...branch.querySelectorAll<HTMLElement>('.tree-leaves:not([hidden]) > .tree-item > .leaf-row')] : []
    return [{heading,rows}]
  })
  const next = new Set([plot, marker, list, ...groups.flatMap(({heading,rows}) => [heading,...rows])])
  for (const node of observed) if (!next.has(node)) { observer.unobserve(node); observed.delete(node) }
  for (const node of next) if (!observed.has(node)) { observer.observe(node); observed.add(node) }
  schedule()
}
onMounted(() => { observer = new ResizeObserver(schedule); track() })
watch(() => props.revision,track,{flush:'post'})
onBeforeUnmount(() => { observer?.disconnect(); observed.clear(); cancelAnimationFrame(frame) })
</script>

<style scoped>
.diagram-art {
  position:absolute; inset:0; inline-size:100%; block-size:100%;
  pointer-events:none; overflow:visible;
  --wood-dark:color-mix(in srgb,var(--tree-branch-ink) 68%,var(--tree-text));
  --wood-light:color-mix(in srgb,var(--tree-branch-ink) 80%,var(--tree-surface));
}
.wood-shadow { stop-color:var(--wood-dark); }
.wood-lit { stop-color:var(--wood-light); }
.wood-core { stop-color:var(--tree-branch-ink); }
.leaf-lit { stop-color:color-mix(in srgb,var(--tree-branch-ink) 74%,var(--tree-meta-ink,var(--tree-branch-ink))); }
.leaf-core { stop-color:var(--tree-branch-ink); }
.tree-roots-art,.tree-limbs-art { fill:var(--tree-branch-ink); }
.tree-roots-art { opacity:.74; }
.tree-grain,.tree-vein,.tree-scar,.tree-twig { fill:none; stroke-linecap:round; }
.tree-grain,.tree-vein { stroke:var(--tree-surface); stroke-width:.62; opacity:.65; }
.tree-scar { stroke:var(--tree-text); stroke-width:.55; opacity:.37; }
.tree-twig { stroke:var(--tree-branch-ink); stroke-width:1.55; opacity:.84; }
</style>
