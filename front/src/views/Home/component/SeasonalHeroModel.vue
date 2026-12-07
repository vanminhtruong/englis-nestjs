<template>
  <div
    ref="stage"
    class="seasonal-model"
    :class="{ 'seasonal-model--interactive': rendering === 'webgl' }"
    :data-seasonal-model="eventId"
    :data-model-renderer="sceneReady ? rendering : 'pending'"
    :role="isChristmas ? 'group' : 'img'"
    :aria-label="label"
    @pointerenter="pauseOnHover"
    @pointerleave="resumeOnLeave"
    @pointerdown="startDrag"
    @pointermove="moveDrag"
    @pointerup="endDrag"
    @pointercancel="endDrag"
    @lostpointercapture="endDrag"
  >
    <HalloweenStormSky v-if="eventId === 'halloween'" :moving="skyMoving" />
    <canvas
      v-show="sceneReady && rendering === 'webgl'"
      ref="surface"
      aria-hidden="true"
      @webglcontextlost="loseContext"
      @webglcontextrestored="restoreContext"
    />
    <canvas v-show="sceneReady && rendering === 'still'" ref="still" aria-hidden="true" />
    <canvas v-show="sceneReady && rendering === 'still' && activeLights" ref="stillGlow" aria-hidden="true" />
    <button
      v-if="isChristmas"
      ref="power"
      class="seasonal-power"
      type="button"
      :aria-label="t(nextLightLabel)"
      :data-light-mode="lightMode"
      :title="t(nextLightLabel)"
      :disabled="!sceneReady"
      @pointerdown.stop
      @focus="focusSwitch"
      @blur="blurSwitch"
      @click.stop="switchLights"
    />
    <span v-if="isChristmas" class="sr-only" aria-live="polite">{{ t('home.christmasLightMode.'+lightMode) }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import HalloweenStormSky from './HalloweenStormSky.vue'
import type { SeasonalModelId } from './seasonal-model/models'
import { loadSeasonalScene } from './seasonal-model/loadSeasonalScene'
import { paintStillCue, projectControl, renderStill, startRenderer } from './seasonal-model/renderer'
import { christmasCycle, lightsCue, nextChristmasMode, type ChaseCue, type ChristmasLightMode } from './seasonal-model/christmasChase'
import type { SceneMesh } from './seasonal-model/lighting'

const props = defineProps<{ eventId: SeasonalModelId; label: string }>()
const { t } = useI18n()
const isChristmas = computed(() => props.eventId === 'christmas')
const stage = ref<HTMLDivElement>()
const surface = ref<HTMLCanvasElement>()
const still = ref<HTMLCanvasElement>()
const stillGlow = ref<HTMLCanvasElement>()
const power = ref<HTMLButtonElement>()
const lightMode=ref<ChristmasLightMode>('steady')
const activeLights=computed(()=>lightMode.value!=='steady')
const nextLightLabel=computed(()=>lightMode.value==='steady'?'home.christmasChase':lightMode.value==='chase'?'home.christmasBlink':'home.christmasSteady')
const rendering = ref<'pending' | 'webgl' | 'still'>('pending')

let renderer: ReturnType<typeof startRenderer>
let model: SceneMesh | undefined
const sceneReady=ref(false)
const skyMoving=ref(false)
let mounted=false
let loadGeneration=0
let sizeObserver: ResizeObserver | undefined
let visibilityObserver: IntersectionObserver | undefined
let themeObserver: MutationObserver | undefined
let motion: MediaQueryList | undefined
let intersecting = false
let contextLost = false
let dark = false
let frame = 0
let lastTick = 0
let lastPaint = 0
let lightTime = 0
let flightTime = 0
let hovering = false
let switchFocused = false
let candleWindowStart = 0
let candleFrames = 0
let stableCandleWindows = 0
let sampledFrames = 0
let slowFrames = 0
let resolution = 1
let candleBudgetSet = false
let stageWidth = 0
let stageHeight = 0
let yaw = -.29
let pitch = -.18
let drag: { id:number; x:number; y:number } | undefined

const canPaint = () => intersecting && !document.hidden
const canSpin = () => !!renderer && !motion?.matches && !(isChristmas.value && (hovering || switchFocused))

function refreshSize() {
  const width = stage.value?.clientWidth ?? 0
  const height = stage.value?.clientHeight ?? 0
  if (!width || !height) return false
  stageWidth=width; stageHeight=height
  const deviceDpr=window.devicePixelRatio || 1
  // Supersample the smaller ornament details. A paused inspection can spend
  // the full resolution once; moving views still use the frame-rate budget.
  const festive=isChristmas.value
  const stillInspection=festive && !activeLights.value && !canSpin()
  const dpr=(festive ? Math.min(width<=420 ? 1.75 : 1.87, Math.max(stillInspection ? 1.22 : 1.08,deviceDpr*1.05))
                    : Math.min(deviceDpr,width<=420 ? 1.5 : 1.65)) *
                    (stillInspection ? 1 : resolution)
  // Thin bare twigs and carved edges need multiple samples across each CSS pixel.
  const halloween=props.eventId==='halloween'
  // Start at a sustainable rotating buffer, then let the frame sampler raise it.
  // The idle 4× buffer and every vertex of the scene are left untouched.
  if(halloween && !candleBudgetSet && canSpin()){
    resolution=width>420 ? .81 : .89
    candleBudgetSet=true
  }
  const candleDpr=canSpin() ? Math.min(4,Math.max(width>420 ? 2.65 : 3,deviceDpr*1.5)) : 4
  const ratio=halloween
    ? Math.min(candleDpr,2048/Math.max(width,height))*(canSpin() ? resolution : 1)
    : Math.min(dpr,(festive ? 900 : 720)/Math.max(width,height))
  const w = Math.max(1, Math.round(width * ratio)), h = Math.max(1, Math.round(height * ratio))
  if (festive && rendering.value === 'still' && stillGlow.value && (stillGlow.value.width !== w || stillGlow.value.height !== h)) {
    stillGlow.value.width = w
    stillGlow.value.height = h
  }
  const canvas = rendering.value === 'webgl' ? surface.value : still.value
  if (!canvas || (canvas.width === w && canvas.height === h)) return false
  canvas.width = w
  canvas.height = h
  return true
}

function queueModel(id:SeasonalModelId){
  const generation=++loadGeneration
  sceneReady.value=false
  model=undefined
  stop()
  void loadSeasonalScene(id).then(scene=>{
    if(generation!==loadGeneration)return
    model=scene
    yaw=-.29
    pitch=id==='hungKings'||id==='vietnamWomensDay'?-.44:-.23
    if(renderer)renderer.upload(scene)
    if(mounted)sync()
  }).catch(()=>{/* A non-rendering scene leaves no stale decoration on the new event. */})
}

function ensureModel() {
  if (!canPaint() || !surface.value || !model) return false
  if (rendering.value === 'pending') {
    try { if (!contextLost) renderer = startRenderer(surface.value,props.eventId==='halloween',isChristmas.value) }
    catch { renderer = undefined }
    if (renderer) renderer.upload(model)
    rendering.value = renderer ? 'webgl' : 'still'
  }
  return true
}

function positionPower() {
  if (!power.value || !model?.control || !isChristmas.value) return
  const p=projectControl(model.control,yaw,pitch)
  const transform=`translate(-50%,-50%) translate3d(${(p.x-50)*stageWidth/100}px,${(p.y-50)*stageHeight/100}px,0)`
  if(power.value.style.transform!==transform) power.value.style.transform=transform
  const pointerEvents=p.depth<-.42 && Math.abs(p.x-50)<14 ? 'none' : ''
  if(power.value.style.pointerEvents!==pointerEvents) power.value.style.pointerEvents=pointerEvents
}

function pauseOnHover(event:PointerEvent) {
  if(renderer && isChristmas.value && event.pointerType==='mouse') { hovering=true; sync() }
}
function resumeOnLeave() { if(hovering){hovering=false;sync()} }
function focusSwitch() {
  switchFocused=!!power.value?.matches(':focus-visible')
  if(switchFocused) sync()
}
function blurSwitch() { if(switchFocused){switchFocused=false;sync()} }

function paint() {
  if (!ensureModel()) return
  refreshSize()
  const cue=lightsCue(lightMode.value,lightTime)
  if (renderer) renderer.render(yaw,pitch,dark,cue,flightTime)
  else if (still.value && model) {
    renderStill(still.value,model,yaw,pitch,dark,activeLights.value,props.eventId==='halloween')
    if(stillGlow.value){
      if(lightMode.value==='blink')renderStill(stillGlow.value,model,yaw,pitch,dark)
      updateStillLights(cue)
    }
  }
  positionPower()
  sceneReady.value=true
}

function updateStillLights(cue?:ChaseCue) {
  if(!stillGlow.value||!model)return
  if(lightMode.value==='blink') {
    stillGlow.value.style.opacity=String(cue?.gain??0)
  }else{
    stillGlow.value.style.opacity='1'
    paintStillCue(stillGlow.value,model,yaw,pitch,cue)
  }
}

function stop() {
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  lastTick = 0
  lastPaint = 0
  sampledFrames = 0
  slowFrames = 0
  candleWindowStart=0
  candleFrames=0
  stableCandleWindows=0
}

// Count presented model draws against wall time. Displays may deliver several RAFs per draw.
function updateCandleResolution(now:number) {
  if(!candleWindowStart){candleWindowStart=now;return}
  candleFrames++
  const elapsed=now-candleWindowStart
  if(elapsed<900)return
  const fps=candleFrames*1000/elapsed
  candleWindowStart=now
  candleFrames=0
  const previous=resolution
  if(fps<56.5){
    resolution=Math.max(.55,resolution*(fps<45?.77:.88))
    stableCandleWindows=0
  }else{
    stableCandleWindows=fps>59 ? stableCandleWindows+1 : 0
    if(stableCandleWindows>=8){
      resolution=Math.min(1,resolution*1.06)
      stableCandleWindows=0
    }
  }
  if(previous!==resolution)refreshSize()
}

function animate(now: number) {
  frame = 0
  const spin = canSpin()
  if (!canPaint() || (!spin && !activeLights.value)) return
  const delta = lastTick ? now - lastTick : 0
  lastTick = now
  if (spin && props.eventId==='halloween') flightTime+=Math.min(delta,45)
  if (activeLights.value) lightTime=(lightTime+Math.min(delta,100))%christmasCycle(lightMode.value)
  if (spin && delta > 0 && !drag) yaw = (yaw + Math.min(delta, 45) * .00030) % (Math.PI * 2)
  if (renderer && delta > 0 && props.eventId!=='halloween') {
    const festive=isChristmas.value
    if (delta > (festive ? 21 : 24)) slowFrames++
    if (++sampledFrames >= (festive ? 28 : 45)) {
      if(slowFrames>(festive ? 7 : 14) && resolution>(festive ? .75 : .66)){
        resolution=Math.max(festive ? .75 : .55,resolution*.84)
        refreshSize()
      }
      sampledFrames=slowFrames=0
    }
  }
  // Keep the 60 Hz schedule on 90/120/144 Hz screens without counting a fixed
  // number of display frames or queueing a catch-up draw after a slow frame.
  const period = 1000 / (renderer && !motion?.matches ? 60 : 24)
  const elapsed = now - lastPaint
  // On a 60 Hz-like schedule, don't skip a model draw merely because
  // this display callback arrived a fraction earlier than 16.7 ms.
  const candleCadence=!!renderer && !motion?.matches && delta>=13.5
  if (!lastPaint || candleCadence || elapsed >= period - .35) {
    lastPaint = !lastPaint || candleCadence || elapsed > period * 2 ? now : lastPaint + period
    const cue=lightsCue(lightMode.value,lightTime)
    if(renderer && props.eventId==='halloween')updateCandleResolution(now)
    if(renderer) renderer.render(yaw,pitch,dark,cue,props.eventId==='halloween' ? flightTime : now)
    else updateStillLights(cue)
    positionPower()
  }
  frame = requestAnimationFrame(animate)
}

function sync() {
  const visible=canPaint()
  skyMoving.value=props.eventId==='halloween' && visible
  if (!visible) { stop(); return }
  paint()
  if (!canSpin() && !activeLights.value) stop()
  else if (!frame) frame = requestAnimationFrame(animate)
}

function switchLights() {
  if (!isChristmas.value) return
  lightMode.value=nextChristmasMode(lightMode.value)
  lightTime=0
  stop()
  sync()
}

function updateTheme() {
  const next = document.documentElement.classList.contains('dark') || document.body.classList.contains('dark')
  if (dark !== next) { dark = next; sync() }
}

function loseContext(event: Event) {
  event.preventDefault()
  stop()
  renderer = undefined
  contextLost = true
  rendering.value = 'still'
  sync()
}

function restoreContext() {
  contextLost = false
  rendering.value = 'pending'
  sync()
}

function startDrag(event: PointerEvent) {
  if (!renderer || !event.isPrimary || event.button !== 0) return
  stage.value?.setPointerCapture(event.pointerId)
  drag = { id:event.pointerId,x:event.clientX,y:event.clientY }
}

function moveDrag(event: PointerEvent) {
  if (!drag || drag.id !== event.pointerId) return
  yaw += (event.clientX - drag.x) * .012
  // Screen Y grows downwards, opposite to the scene's vertical axis.
  pitch = Math.max(-.69, Math.min(.38, pitch - (event.clientY - drag.y) * .007))
  drag.x = event.clientX
  drag.y = event.clientY
  if (!frame) sync()
}

function endDrag(event: PointerEvent) {
  if (drag?.id === event.pointerId) drag = undefined
}

watch(() => props.eventId, id => {
  lightMode.value='steady'
  lightTime=0
  queueModel(id)
},{immediate:true})
onMounted(() => {
  if (!stage.value) return
  mounted=true
  const rect=stage.value.getBoundingClientRect()
  intersecting=rect.bottom>0&&rect.top<window.innerHeight
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  if (typeof IntersectionObserver !== 'undefined') {
    visibilityObserver = new IntersectionObserver(([entry]) => {
      intersecting = Boolean(entry?.isIntersecting)
      sync()
    })
    visibilityObserver.observe(stage.value)
  } else intersecting = true
  if (typeof ResizeObserver !== 'undefined') {
    sizeObserver = new ResizeObserver(() => { if (canPaint() && refreshSize()) paint() })
    sizeObserver.observe(stage.value)
  } else window.addEventListener('resize',sync)
  themeObserver = new MutationObserver(updateTheme)
  themeObserver.observe(document.documentElement,{ attributes:true,attributeFilter:['class'] })
  themeObserver.observe(document.body,{ attributes:true,attributeFilter:['class'] })
  updateTheme()
  sync()
})

onBeforeUnmount(() => {
  mounted=false
  loadGeneration++
  stop()
  renderer?.dispose()
  sizeObserver?.disconnect()
  visibilityObserver?.disconnect()
  themeObserver?.disconnect()
  motion?.removeEventListener('change',sync)
  document.removeEventListener('visibilitychange',sync)
  window.removeEventListener('resize',sync)
})
</script>

<style scoped>
.seasonal-model {
  position: relative;
  isolation: isolate;
  contain: layout paint;
  width: 100%;
  max-width: 34rem;
  aspect-ratio: 1;
  touch-action: pan-y pinch-zoom;
  background:
    radial-gradient(ellipse at 50% 43%, var(--event-glow) 0, transparent 64%),
    radial-gradient(ellipse at 50% 82%, color-mix(in srgb, var(--seasonal-accent) 27%, transparent) 0, transparent 57%);
}
.seasonal-model::before {
  content: '';
  position: absolute;
  inset: 64% 16% 4%;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 50% 42%, color-mix(in srgb, var(--seasonal-ink) 28%, transparent) 0, transparent 55%),
    radial-gradient(ellipse at 50% 58%, color-mix(in srgb, var(--seasonal-highlight) 24%, transparent) 0, transparent 69%);
}
.seasonal-model--interactive { cursor: grab; }
.seasonal-model--interactive:active { cursor: grabbing; }
canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.seasonal-power {
  position: absolute;
  z-index: 2;
  top: 50%;
  left: 50%;
  width: 49px;
  height: 44px;
  border-radius: 11px;
  cursor: pointer;
  touch-action: manipulation;
}
.seasonal-power:focus-visible { outline: 2px solid var(--seasonal-highlight); outline-offset: -4px; }
.seasonal-power:disabled { cursor: wait; }
</style>
