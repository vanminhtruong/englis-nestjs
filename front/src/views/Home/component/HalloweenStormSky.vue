<template>
  <div class="storm" data-halloween-sky :data-moving="moving" aria-hidden="true">
    <!-- Static vector layers stay crisp at any canvas resolution. -->
    <svg class="storm__clouds" viewBox="0 0 600 600" preserveAspectRatio="none" focusable="false">
      <defs>
        <path :id="id('bank-contour')" d="M0 0H600V135C580 138 562 125 540 128c-30 4-45-15-66-15-18 0-33 11-57 4-22-6-42-2-56-8-20-8-30-22-59-18-25 4-44-17-70-15-17 1-28 13-53 9-19-4-43 7-64 4-23-3-31 13-56 11C39 99 14 106 0 118Z" />
        <clipPath :id="id('inside-bank')"><use :href="'#' + id('bank-contour')" /></clipPath>
        <radialGradient :id="id('cloud-light')">
          <stop stop-color="var(--storm-flash-core)" stop-opacity=".96" />
          <stop offset=".29" stop-color="var(--storm-flash-core)" stop-opacity=".72" />
          <stop offset=".7" stop-color="var(--storm-flash-edge)" stop-opacity=".28" />
          <stop offset="1" stop-color="var(--storm-flash-edge)" stop-opacity="0" />
        </radialGradient>
        <radialGradient :id="id('cloud-density')">
          <stop stop-color="black" stop-opacity=".93" />
          <stop offset=".62" stop-color="black" stop-opacity=".68" />
          <stop offset="1" stop-color="black" stop-opacity="0" />
        </radialGradient>
        <mask :id="id('cloud-folds')" maskUnits="userSpaceOnUse" x="-134" y="-60" width="268" height="120">
          <rect x="-134" y="-60" width="268" height="120" fill="white" />
          <g :fill="fill('cloud-density')">
            <ellipse cx="-53" cy="-19" rx="51" ry="19" transform="rotate(8 -53 -19)" />
            <ellipse cx="18" cy="-33" rx="43" ry="27" />
            <ellipse cx="46" cy="9" rx="37" ry="13" transform="rotate(-12 46 9)" />
            <ellipse cx="-14" cy="22" rx="34" ry="16" />
            <ellipse cx="-83" cy="18" rx="28" ry="13" />
          </g>
        </mask>
        <!-- Static distortion breaks the lit edges into billows; only the outer SVG opacity animates. -->
        <filter :id="id('billows')" filterUnits="userSpaceOnUse" x="-134" y="-60" width="268" height="120">
          <feTurbulence type="fractalNoise" baseFrequency=".018 .039" numOctaves="2" seed="8" result="density" />
          <feDisplacementMap in="SourceGraphic" in2="density" scale="29" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <g :id="id('lit-cloud')" :filter="fill('billows')">
          <g :mask="fill('cloud-folds')" :fill="fill('cloud-light')">
            <ellipse cx="-2" cy="-2" rx="129" ry="49" opacity=".78" />
            <ellipse cx="-41" cy="4" rx="60" ry="20" transform="rotate(-10 -41 4)" />
            <ellipse cx="12" cy="-7" rx="48" ry="25" transform="rotate(12 12 -7)" />
            <ellipse cx="61" cy="0" rx="46" ry="16" transform="rotate(-17 61 0)" opacity=".83" />
          </g>
        </g>
        <linearGradient :id="id('sky')" x2="0%" y2="100%">
          <stop offset="0" stop-color="var(--storm-top)" />
          <stop offset=".31" stop-color="var(--storm-middle)" />
          <stop offset=".62" stop-color="var(--storm-haze)" />
          <stop offset="1" stop-color="var(--storm-earth)" />
        </linearGradient>
        <radialGradient :id="id('horizon')" cx=".48" cy=".68" r=".62">
          <stop stop-color="var(--seasonal-highlight)" stop-opacity=".038" />
          <stop offset=".56" stop-color="var(--seasonal-accent)" stop-opacity=".014" />
          <stop offset="1" stop-color="var(--seasonal-accent)" stop-opacity="0" />
        </radialGradient>
        <radialGradient :id="id('shadow')" cx=".5" cy=".47" r=".51">
          <stop stop-color="var(--storm-cloud-core)" stop-opacity=".88" />
          <stop offset=".62" stop-color="var(--storm-cloud-edge)" stop-opacity=".44" />
          <stop offset="1" stop-color="var(--storm-cloud-edge)" stop-opacity="0" />
        </radialGradient>
        <radialGradient :id="id('mist')" cx=".53" cy=".49" r=".5">
          <stop class="storm__mist-core" stop-color="var(--storm-mist-core)" />
          <stop offset=".65" stop-color="var(--storm-mist-edge)" stop-opacity=".055" />
          <stop offset="1" stop-color="var(--storm-mist-edge)" stop-opacity="0" />
        </radialGradient>
        <linearGradient :id="id('bank')" x2="11%" y2="100%">
          <stop stop-color="var(--storm-bank-top)" stop-opacity=".76" />
          <stop offset=".59" stop-color="var(--storm-bank-mid)" stop-opacity=".64" />
          <stop offset="1" stop-color="var(--storm-bank-edge)" stop-opacity=".12" />
        </linearGradient>
        <linearGradient :id="id('foreground')" x2="0%" y2="100%">
          <stop stop-color="#222123" stop-opacity="0" />
          <stop offset="1" stop-color="#222123" stop-opacity=".66" />
        </linearGradient>
      </defs>
      <path d="M0 0H600V600H0Z" :fill="fill('sky')" />
      <path d="M0 0H600V600H0Z" :fill="fill('horizon')" />
      <g :fill="fill('shadow')">
        <ellipse v-for="([x,y,rx,ry,turn,alpha], i) in shadow" :key="i" :cx="x" :cy="y" :rx="rx" :ry="ry" :transform="`rotate(${turn} ${x} ${y})`" :opacity="alpha" />
      </g>
      <use :href="'#' + id('bank-contour')" :fill="fill('bank')" />
      <path d="M0 54c22-17 47-17 68-5s36 7 60-1 50 2 72 13c31 15 56-6 76 4 26 13 47 12 69 14 18 2 31 15 49 18-25 5-49 1-68-2-30-5-42-11-66-6-23 4-42-14-70-14-17 0-26 10-47 8-20-2-38 9-58 8-19 0-46 11-85 9Z" class="storm__cloud-rim" fill="var(--storm-cloud-rim)" />
      <g :fill="fill('mist')">
        <ellipse v-for="([x,y,rx,ry,turn,alpha], i) in mist" :key="i" :cx="x" :cy="y" :rx="rx" :ry="ry" :transform="`rotate(${turn} ${x} ${y})`" :opacity="alpha" />
      </g>
      <path d="M0 477C78 480 104 466 182 480s118 26 194 13 143-22 224-9v116H0Z" :fill="fill('foreground')" />
    </svg>
    <!-- Only the small sky overlays animate. The model and the static sky keep their own layers. -->
    <svg
      v-for="cell in stormCells" :key="cell.distance"
      class="storm__cell" :class="'storm__cell--' + cell.distance"
      :data-cloud-flash="cell.distance" :viewBox="cell.viewBox" preserveAspectRatio="none" focusable="false"
      @animationstart.self="playThunder(cell.distance)" @animationiteration.self="playThunder(cell.distance)"
    >
      <g :clip-path="fill('inside-bank')">
        <use :href="'#' + id('lit-cloud')" :transform="cell.transform" />
      </g>
    </svg>
    <svg class="storm__flash" data-halloween-lightning viewBox="307 40 270 287" preserveAspectRatio="none" focusable="false">
      <defs>
        <radialGradient :id="id('flare')" cx=".5" cy=".5" r=".5">
          <stop stop-color="#d9e0e9" stop-opacity=".18" />
          <stop offset=".43" stop-color="#96a0b2" stop-opacity=".075" />
          <stop offset="1" stop-color="#96a0b2" stop-opacity="0" />
        </radialGradient>
        <linearGradient :id="id('bolt')" x2="8%" y2="100%">
          <stop stop-color="#ebe5e1" stop-opacity=".13" />
          <stop offset=".13" stop-color="#fff8eb" />
          <stop offset=".76" stop-color="#fff2cc" />
          <stop offset="1" stop-color="#ffd27c" stop-opacity=".16" />
        </linearGradient>
      </defs>
      <ellipse cx="461" cy="154" rx="77" ry="78" :fill="fill('flare')" />
      <g fill="none" stroke-linejoin="round" stroke-linecap="round">
        <path :d="bolt" stroke="#ffe5b2" stroke-width="12" opacity=".11" />
        <path :d="bolt" stroke="#ffe5b2" stroke-width="5.4" opacity=".27" />
        <path :d="bolt" :stroke="fill('bolt')" stroke-width="2.75" />
        <path d="m466 103 25 19-4 11 30 13 8 18 16 4m-95 1-19 20 4 10-21 7-17 22m71-67 29 7 1 16 14 4 13 16m-71-61-27 6-15-5-31 15" :stroke="fill('bolt')" stroke-width="1.55" opacity=".9" />
        <path d="m489 132 18-1 17 8m-98 50-16-6-18 12m102-14 17-7 8 7m-84-30-13 17-14 3" :stroke="fill('bolt')" stroke-width=".93" opacity=".72" />
      </g>
    </svg>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import { useStormThunder } from '@/composables/useStormThunder'

const props = defineProps<{ moving: boolean }>()
const playThunder = useStormThunder(() => props.moving)
const stormCells = [
  { distance: 'near', viewBox: '330 0 270 144', transform: 'translate(466 72) rotate(6)' },
  { distance: 'far', viewBox: '30 0 270 144', transform: 'translate(158 57) rotate(-5) scale(-.92 .84)' },
] as const
const namespace=useId()
const id=(part:string)=>`${namespace}-halloween-${part}`
const fill=(part:string)=>`url(#${id(part)})`
const bolt='M474 65l-14 29 6 9-22 23 6 18-19 16 15 9-4 23 17 12-7 19 14 21-6 23'
const shadow=[
  [39,62,144,54,-8,.84],[131,29,147,55,5,.92],[303,51,174,58,9,.89],
  [486,74,172,65,9,.91],[579,128,114,48,-15,.78],
  [37,181,126,44,16,.63],[136,166,159,39,-12,.49],[263,123,151,36,7,.62],
  [450,106,143,44,3,.62],[522,222,157,43,-8,.46],
  [67,299,146,38,-9,.30],[566,330,146,42,12,.33],
]
const mist=[
  [109,114,147,16,-9,.23],[186,111,123,23,3,.33],[310,151,137,20,6,.31],
  [532,161,129,27,-8,.33],[56,243,124,16,10,.37],[142,214,151,31,-10,.47],
  [250,234,182,27,2,.55],[335,208,132,20,-6,.34],[438,263,165,34,9,.43],
  [548,293,146,20,-6,.42],[238,338,199,28,-8,.42],[401,373,216,35,7,.37],
]
</script>

<style scoped>
.storm {
  /* Daytime overcast: diffuse daylight behind a darker cloud bank. */
  --storm-top: #697984;
  --storm-middle: #8c9ca6;
  --storm-haze: #a19b8e;
  --storm-earth: #4b413c;
  --storm-cloud-core: #3c4954;
  --storm-cloud-edge: #57616a;
  --storm-mist-core: #d3dce0;
  --storm-mist-edge: #b3b0a6;
  --storm-bank-top: #3d4a54;
  --storm-bank-mid: #56636e;
  --storm-bank-edge: #76818a;
  --storm-cloud-rim: #c9cbd0;
  --storm-mist-opacity: .32;
  --storm-rim-opacity: .19;
  --storm-flash-core: color-mix(in srgb, var(--storm-mist-core) 25%, #fff8eb);
  --storm-flash-edge: color-mix(in srgb, var(--storm-cloud-rim) 30%, #d9e0e9);
  --storm-cycle: 8.6s;
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: .9rem;
  pointer-events: none;
  contain: layout paint;
}
.dark .storm {
  --storm-top: #05080f;
  --storm-middle: #101722;
  --storm-haze: #1d1716;
  --storm-earth: #120f13;
  --storm-cloud-core: #0b0e13;
  --storm-cloud-edge: #14141a;
  --storm-mist-core: #647587;
  --storm-mist-edge: #645b5b;
  --storm-bank-top: #0c1016;
  --storm-bank-mid: #15181f;
  --storm-bank-edge: #28232a;
  --storm-cloud-rim: #504b47;
  --storm-mist-opacity: .18;
  --storm-rim-opacity: .08;
  --storm-cycle: 10.7s;
}
.storm__mist-core { stop-opacity: var(--storm-mist-opacity); }
.storm__cloud-rim { opacity: var(--storm-rim-opacity); }
.storm > svg { display: block; width: 100%; height: 100%; }
.storm > .storm__cell {
  position: absolute;
  top: 0;
  width: 45%;
  height: 24%;
  opacity: 0;
  animation: halloween-cloud-near var(--storm-cycle) linear infinite paused;
  animation-delay: calc(var(--storm-cycle) * .043);
}
.storm > .storm__cell--near { left: 55%; }
.storm > .storm__cell--far {
  left: 5%;
  animation-name: halloween-cloud-far;
  animation-delay: calc(var(--storm-cycle) * .535);
}
@keyframes halloween-cloud-near {
  0%, 12%, 100% { opacity: 0; }
  1.45% { opacity: .60; }
  2.9% { opacity: .16; }
  4.55% { opacity: .93; }
  6.3% { opacity: .52; }
  8.35% { opacity: .23; }
}
@keyframes halloween-cloud-far {
  0%, 15%, 100% { opacity: 0; }
  2.5% { opacity: .55; }
  4.9% { opacity: .09; }
  7.65% { opacity: .76; }
  10.1% { opacity: .29; }
}
.storm > .storm__flash {
  position: absolute;
  left: 51.1667%;
  top: 6.6667%;
  width: 45%;
  height: 47.8333%;
  opacity: 0;
  animation: halloween-distant-lightning var(--storm-cycle) linear infinite paused;
}
.storm[data-moving="true"] .storm__cell,
.storm[data-moving="true"] .storm__flash { animation-play-state: running; }
/* A shared timeline keeps both flashes aligned when the theme changes mid-cycle. */
.dark .storm > .storm__flash {
  --storm-bolt-gap: .06;
  --storm-bolt-hold: .58;
  --storm-bolt-fade: .33;
  --storm-bolt-tail: .12;
}
@keyframes halloween-distant-lightning {
  0%, 5.5%, 16%, 100% { opacity: 0; }
  6.35% { opacity: .61; }
  7.3% { opacity: var(--storm-bolt-gap, .96); }
  8.75%, 9.45% { opacity: .96; }
  10.8% { opacity: var(--storm-bolt-hold, .96); }
  11.7% { opacity: var(--storm-bolt-fade, .77); }
  13.5% { opacity: var(--storm-bolt-tail, .40); }
}
@media (prefers-reduced-motion: reduce) {
  .storm > .storm__cell,
  .storm > .storm__flash { animation: none; }
}
</style>
