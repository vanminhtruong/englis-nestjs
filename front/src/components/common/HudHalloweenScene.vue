<template>
  <!-- Hand-drawn vector panorama. Reusable geometry is instanced within each
       SVG, not downloaded imagery. All paint follows the active app palette. -->
  <svg class="hud-halloween-scene" viewBox="0 0 480 112" preserveAspectRatio="xMaxYMax meet"
    xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <defs>
      <!-- Baked lighting: soft contact occlusion, directional shadows and
           bounced light. These are SVG paint servers, not blur/filter passes. -->
      <radialGradient :id="id('contact')">
        <stop stop-color="var(--hh-occlusion)" stop-opacity=".84"/>
        <stop offset=".48" stop-color="var(--hh-occlusion)" stop-opacity=".48"/>
        <stop offset="1" stop-color="var(--hh-occlusion)" stop-opacity="0"/>
      </radialGradient>
      <linearGradient :id="id('cast')" x1="1" x2="0" y1="0" y2=".5">
        <stop stop-color="var(--hh-occlusion)" stop-opacity=".65"/>
        <stop offset=".42" stop-color="var(--hh-occlusion)" stop-opacity=".28"/>
        <stop offset="1" stop-color="var(--hh-occlusion)" stop-opacity="0"/>
      </linearGradient>
      <radialGradient :id="id('sky-light')" cx=".66" cy=".22" r=".73">
        <stop stop-color="var(--hh-sky-light)" stop-opacity=".37"/>
        <stop offset=".52" stop-color="var(--hh-sky-light)" stop-opacity=".13"/>
        <stop offset="1" stop-color="var(--hh-sky-light)" stop-opacity="0"/>
      </radialGradient>
      <radialGradient :id="id('ground-light')" cx=".52" cy=".15" r=".78">
        <stop stop-color="var(--hh-lamp-light)" stop-opacity=".70"/>
        <stop offset=".37" stop-color="var(--hh-lamp-light)" stop-opacity=".35"/>
        <stop offset="1" stop-color="var(--hh-lamp-light)" stop-opacity="0"/>
      </radialGradient>
      <linearGradient :id="id('wall-depth')" x1="0" y1="0" x2=".9" y2=".65">
        <stop stop-color="var(--hh-occlusion)" stop-opacity=".52"/>
        <stop offset=".48" stop-color="var(--hh-occlusion)" stop-opacity=".12"/>
        <stop offset="1" stop-color="var(--hh-sky-light)" stop-opacity=".18"/>
      </linearGradient>
      <linearGradient :id="id('eaves-shadow')" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="var(--hh-occlusion)" stop-opacity=".86"/>
        <stop offset="1" stop-color="var(--hh-occlusion)" stop-opacity="0"/>
      </linearGradient>
      <radialGradient :id="id('pumpkin-volume')" cx=".63" cy=".24" r=".77">
        <stop stop-color="var(--hh-pumpkin-light)"/>
        <stop offset=".36" stop-color="var(--hh-pumpkin)"/>
        <stop offset=".82" stop-color="var(--hh-pumpkin-shadow)"/>
        <stop offset="1" stop-color="var(--hh-pumpkin)"/>
      </radialGradient>
      <radialGradient :id="id('candle')">
        <stop stop-color="var(--hh-lamp-light)" stop-opacity=".9"/>
        <stop offset=".27" stop-color="var(--hh-lamp-light)" stop-opacity=".42"/>
        <stop offset="1" stop-color="var(--hh-lamp-light)" stop-opacity="0"/>
      </radialGradient>
      <linearGradient :id="id('window-glass')" x1="0" y1="0" x2=".2" y2="1">
        <stop stop-color="var(--hh-window)"/>
        <stop offset=".5" stop-color="var(--hh-lamp-light)"/>
        <stop offset="1" stop-color="var(--hh-pumpkin-shadow)"/>
      </linearGradient>
      <!-- Fade the actual vector coordinate space, not the letterboxed SVG
           viewport. This keeps the transition soft at every control width. -->
      <linearGradient :id="id('landscape-fade')" x1="0" y1="0" x2="1" y2="0">
        <stop stop-color="white" stop-opacity="0"/>
        <stop offset=".12" stop-color="white" stop-opacity=".32"/>
        <stop offset=".29" stop-color="white"/>
        <stop offset=".95" stop-color="white"/>
        <stop offset="1" stop-color="white" stop-opacity=".1"/>
      </linearGradient>
      <mask :id="id('landscape-mask')" maskUnits="userSpaceOnUse" x="0" y="0" width="480" height="112">
        <rect width="480" height="112" :fill="paint('landscape-fade')"/>
      </mask>
      <linearGradient :id="id('sky')" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="var(--hh-sky-top)"/><stop offset=".72" stop-color="var(--hh-sky-bottom)"/>
        <stop offset="1" stop-color="var(--hh-mist)"/>
      </linearGradient>
      <radialGradient :id="id('halo')">
        <stop stop-color="var(--hh-orb)" stop-opacity=".6"/>
        <stop offset=".45" stop-color="var(--hh-orb)" stop-opacity=".18"/>
        <stop offset="1" stop-color="var(--hh-orb)" stop-opacity="0"/>
      </radialGradient>
      <linearGradient :id="id('earth')" x2="0" y2="1">
        <stop stop-color="var(--hh-earth-light)"/><stop offset="1" stop-color="var(--hh-earth)"/>
      </linearGradient>
      <linearGradient :id="id('wall')" x2=".9" y2="1">
        <stop stop-color="var(--hh-wall-light)"/><stop offset="1" stop-color="var(--hh-wall)"/>
      </linearGradient>
      <linearGradient :id="id('roof')" x2=".7" y2="1">
        <stop stop-color="var(--hh-roof-light)"/><stop offset="1" stop-color="var(--hh-wood)"/>
      </linearGradient>
      <linearGradient :id="id('pumpkin')" x2=".3" y2="1">
        <stop stop-color="var(--hh-pumpkin-light)"/><stop offset=".6" stop-color="var(--hh-pumpkin)"/>
        <stop offset="1" stop-color="var(--hh-pumpkin-shadow)"/>
      </linearGradient>
      <linearGradient :id="id('stone')" x2=".7" y2="1">
        <stop stop-color="var(--hh-stone-light)"/><stop offset="1" stop-color="var(--hh-stone)"/>
      </linearGradient>
      <linearGradient :id="id('fog')" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="var(--hh-mist)" stop-opacity="0"/><stop offset=".5" stop-color="var(--hh-mist)" stop-opacity=".42"/>
        <stop offset="1" stop-color="var(--hh-mist)" stop-opacity="0"/>
      </linearGradient>
      <g :id="id('fir')">
        <path d="M-1 0 0-38 1 0ZM0-43-9-29-5-30-13-20-7-21-17-8-9-10-20-2Q0 2 20-2L9-10 17-8 7-21 13-20 5-30 9-29Z" fill="currentColor"/>
      </g>
      <g :id="id('bare-tree')">
        <path d="M-13 0Q-6-5-5-16L-7-38-13-52-21-59-23-70-18-61-9-57-6-44-3-36-2-58-8-70-8-84-4-73 1-65 5-53 12-65 13-77 19-84 17-70 15-63 9-49 6-35 16-42 25-55 32-59 26-49 21-37 10-29 6-20 7-8 15 0 5-3-1-7-5 0Z" fill="currentColor"/>
        <path d="M-10-46-25-46-34-57M-21-59-33-65-38-76M-2-59 3-78 0-90M16-42 28-39 38-46M25-55 25-69 31-77M-6-27-16-32-22-42M10-29 18-23 29-28" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none"/>
        <path d="M-3-4Q2-21-2-40M3-25 9-40M-3-49-8-58" stroke="var(--hh-bark)" stroke-width="1.1" fill="none" opacity=".75"/>
        <path d="M3-5Q6-14 2-28L5-45 12-61 14-74M6-34 19-44 29-55M-5-41-11-55-20-62M-3-7-6-18-3-26" fill="none" stroke="var(--hh-sky-light)" stroke-width=".95" stroke-linecap="round" opacity=".52"/>
        <path d="M-1-7q-4-7-2-15m2-3-2-10m-2-3-4-10M4-19l-1-12m9-14 6-6M-10-55l-5-3" stroke="var(--hh-occlusion)" stroke-width=".8" opacity=".7" fill="none"/>
        <path d="M-13-53-20-61-28-62-35-69M-8-69-15-77-15-85M2-63 8-72 8-81M15-62 20-68 27-70M22-43 32-44 40-40M-31-54-39-55-44-62" stroke="currentColor" stroke-width=".75" fill="none" stroke-linecap="round"/>
      </g>
      <g :id="id('grave')">
        <ellipse cx="0" cy="1" rx="18" ry="5" :fill="paint('contact')"/>
        <path d="M-10-23Q0-39 10-23L12 0 16-3 14-25Q5-40-3-33Z" fill="var(--hh-stone)" stroke="var(--hh-wood)" stroke-width=".6"/>
        <path d="M-12 0-10-23Q0-39 10-23L12 0Z" :fill="paint('stone')" stroke="var(--hh-wood)" stroke-width=".6"/>
        <path d="M-10-23Q0-39 10-23L12 0" stroke="var(--hh-stone-light)" stroke-width="1" fill="none" opacity=".75"/>
        <path d="M-11-3q7-1 10 1m4-1 7-2M-8-16l3-2m9 7 3-2M-5-25l2-1" stroke="var(--hh-stone-engraving)" stroke-width=".6" fill="none" opacity=".58"/>
        <path d="M-7-4-6-22Q0-29 6-22L7-4Z" fill="none" stroke="var(--hh-stone-light)" stroke-width=".7" opacity=".75"/>
        <path d="M0-22v10m-4-6h8m-8 9h8m-10 6h5" stroke="var(--hh-stone-engraving)" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M-4-30-1-25-3-20M11-10 7-7 9-3" stroke="var(--hh-stone-engraving)" fill="none" stroke-width=".65"/>
        <path d="M-14 0h28l2 3h-32Z" fill="var(--hh-stone)" stroke="var(--hh-wood)" stroke-width=".6"/>
      </g>
      <g :id="id('cross')">
        <path d="M-3 0v-15h-9v-6h9v-10h6v10h9v6H3V0Z" :fill="paint('stone')" stroke="var(--hh-wood)" stroke-width=".65"/>
        <path d="M-1-29v27m-9-17H9" fill="none" stroke="var(--hh-stone-light)" stroke-width=".7" opacity=".9"/>
        <path d="M-8 0H8l2 3h-20Z" fill="var(--hh-stone)"/>
      </g>
      <g :id="id('pumpkin-shape')">
        <ellipse cy="1" rx="22" ry="6" :fill="paint('contact')"/>
        <ellipse class="hh-pumpkin-glow" cy="0" rx="24" ry="7" :fill="paint('ground-light')" opacity=".8"/>
        <ellipse class="hh-pumpkin-glow" cy="-8" rx="22" ry="19" :fill="paint('candle')" opacity=".72"/>
        <path d="M-2-23q1-9 8-11l1 4q-5 1-5 8Z" fill="var(--hh-stem)" stroke="var(--hh-wood)" stroke-width=".7"/>
        <path d="M-4-23C-15-29-21-20-18-10Q-16 1-5 0Q0 3 6 0Q19 1 19-12C20-23 11-28 4-23Z" :fill="paint('pumpkin-volume')" stroke="var(--hh-pumpkin-shadow)" stroke-width=".9"/>
        <path d="M-6-23Q-12-12-7-1Q-4 1 0 0Q-5-12 0-24ZM6-23Q15-15 9-1Q15-3 17-11Q19-20 12-24Z" fill="var(--hh-pumpkin-light)" opacity=".21"/>
        <path d="M-5-23Q-14-15-9-2M4-23Q13-15 8-2M-12-23Q-20-14-14-5M12-23Q19-15 14-5" stroke="var(--hh-pumpkin-shadow)" stroke-width="1.2" fill="none" opacity=".6"/>
        <path d="M-9-23Q-16-18-14-13M0-24Q-4-20-4-18M11-22Q15-19 16-16" stroke="var(--hh-pumpkin-light)" stroke-width="1.15" stroke-linecap="round" fill="none"/>
        <path d="m-13-13 5-7 5 7Zm16 0 5-7 5 7ZM-2-11 0-15l3 4ZM-13-9-7-7-6-10-2-7 1-7 3-9 6-7 13-9Q10-2 0-2T-13-9Z" fill="var(--hh-carve)" stroke="var(--hh-pumpkin-shadow)" stroke-width=".9"/>
        <path d="m-13-13 10 0m6 0h10M-2-11h5M-11-7q5 6 11 5t11-5" stroke="var(--hh-pumpkin-light)" stroke-width=".6" fill="none" opacity=".82"/>
      </g>
      <path :id="id('bat')" d="M0 2Q-6-5-14-4-9-1-10 4-5 1-2 6L0 4 2 6Q5 1 10 4 9-1 14-4 6-5 0 2Z" fill="currentColor"/>
    </defs>

    <g :mask="paint('landscape-mask')">
    <!-- Sky, horizon, layered forest and winding terrain. -->
    <rect width="480" height="112" :fill="paint('sky')"/>
    <rect width="480" height="82" :fill="paint('sky-light')"/>
    <g class="hh-day">
      <ellipse cx="355" cy="24" rx="56" ry="45" :fill="paint('halo')"/>
      <circle cx="355" cy="24" r="13" fill="var(--hh-orb)" opacity=".96"/>
      <path d="M50 16Q66 10 85 16T124 17M205 13Q230 5 249 12T284 11M363 32Q390 23 417 29T467 26" stroke="var(--hh-cloud)" stroke-width="4" stroke-linecap="round" fill="none" opacity=".55"/>
    </g>
    <g class="hh-night">
      <ellipse cx="355" cy="24" rx="58" ry="46" :fill="paint('halo')"/>
      <circle cx="355" cy="24" r="16" fill="var(--hh-orb)"/>
      <path d="M348 15q6-5 13 0m-13 13 7 5m7-14 3 5" stroke="var(--hh-stone)" stroke-width="2.5" fill="none" opacity=".27"/>
      <path d="M95 12h2m37 13h1m68-16h2m83 8h2m98-4h1m38 13h2m37-16h1" stroke="var(--hh-orb)" stroke-linecap="round" opacity=".6"/>
      <path d="M254 32Q277 25 311 32T375 32T457 30" fill="none" stroke="var(--hh-cloud)" stroke-width="4" opacity=".32"/>
    </g>
    <path d="M0 70Q37 46 78 61T151 51T224 61T304 47T384 56T480 43V112H0Z" fill="var(--hh-ridge)" opacity=".7"/>
    <g color="var(--hh-far-tree)" opacity=".82">
      <use v-for="(t,i) in farTrees" :key="i" :href="href('fir')" :transform="t"/>
    </g>
    <path d="M0 80Q58 67 105 77T206 72T310 69T402 73T480 68V112H0Z" fill="var(--hh-mid-earth)"/>
    <g color="var(--hh-mid-tree)" opacity=".88">
      <use v-for="(t,i) in midTrees" :key="i" :href="href('fir')" :transform="t"/>
      <use :href="href('bare-tree')" transform="translate(93 85) scale(.73)"/>
      <use :href="href('bare-tree')" transform="translate(407 84) scale(.68)"/>
    </g>
    <path d="M0 88Q48 81 107 89T226 82T353 84T480 79V112H0Z" :fill="paint('earth')"/>
    <!-- Continuous mist and a winding footpath tie every object to the ground. -->
    <path d="M0 73Q75 66 148 79T287 75T480 73L480 88Q400 83 329 90T150 87T0 91Z" :fill="paint('fog')"/>
    <path d="M254 79Q242 89 278 96T331 112H210Q237 104 233 97T250 79Z" fill="var(--hh-path)" opacity=".58"/>
    <path d="M250 82q-8 10 28 15t49 14" stroke="var(--hh-stone-light)" stroke-width="1" fill="none" opacity=".4"/>
    <g class="hh-cast-shadows" :fill="paint('cast')">
      <path d="M188 77 308 79 268 94 118 106 135 99 179 88ZM138 96 154 101 65 112H22L109 104ZM469 102 480 106 409 112H368ZM328 94 343 97 304 104 281 106ZM371 92 380 96 333 104 310 106ZM399 102 417 106 370 112H345Z"/>
    </g>
    <g class="hh-contact-shadows" :fill="paint('contact')">
      <ellipse cx="244" cy="83" rx="82" ry="10"/>
      <ellipse cx="146" cy="103" rx="25" ry="6"/>
      <ellipse cx="468" cy="106" rx="27" ry="5"/>
      <ellipse cx="330" cy="96" rx="15" ry="4"/>
      <ellipse cx="403" cy="105" rx="21" ry="6"/>
    </g>
    <g class="hh-night hh-light-pools" :fill="paint('ground-light')">
      <path d="M196 61 208 62 227 96Q198 102 167 96Z" opacity=".67"/>
      <path d="M255 63 266 64 287 94Q267 100 242 94Z" opacity=".65"/>
      <ellipse cx="181" cy="105" rx="32" ry="9" opacity=".8"/>
      <ellipse cx="437" cy="108" rx="31" ry="7" opacity=".77"/>
    </g>
    <g stroke="var(--hh-stone-light)" stroke-linecap="round" stroke-width=".65" fill="none" opacity=".55">
      <path d="M88 96l5-1m13 5 5-1m88 6 5-1m78-1 5 1m25 4 6-1m44-5 3-1m60 8 5-1"/>
    </g>

    <!-- Witch's house: crooked timber gables, stone chimney, shingles,
         inset leaded windows, roof highlights and a weathered doorway. -->
    <g class="hh-house" transform="translate(239 78)">
      <ellipse cx="12" cy="4" rx="85" ry="7" fill="var(--hh-earth)" opacity=".55"/>
      <!-- The crooked witch tower rises behind the cottage. Its pointed,
           curled slate roof and leaded lancet window make a gothic silhouette. -->
      <g class="hh-turret">
        <path d="M50-48 54 1 81 2 80-48Z" :fill="paint('wall')" stroke="var(--hh-wood)" stroke-width="1.4"/>
        <path d="M47-45Q59-57 64-77Q66-68 78-75Q71-67 76-57L87-45 68-49Z" :fill="paint('roof')" stroke="var(--hh-wood)" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M50-46Q61-56 65-70M58-49l18-1m-14-6 12-1" stroke="var(--hh-roof-light)" stroke-width="1.15" fill="none" opacity=".85"/>
        <path d="M63-21v-16Q68-46 73-37V-21Z" fill="var(--hh-window)" stroke="var(--hh-wood)" stroke-width="1.8"/>
        <path d="M68-40v19m-5-9h10" stroke="var(--hh-wood)" stroke-width="1"/>
        <path d="M55-14h25M55-1h27m-24-12v12m16-12v12" stroke="var(--hh-wood)" stroke-width="1" opacity=".7"/>
      </g>
      <path d="M61-42 72-47 75-6 61 1Z" :fill="paint('wall')" stroke="var(--hh-wood)" stroke-width="1"/>
      <path d="M61-42 72-47 75-6 61 1Z" fill="var(--hh-sky-light)" opacity=".13"/>
      <path d="M-57-40-49-1 61 1 61-42 31-58-19-58Z" :fill="paint('wall')" stroke="var(--hh-wood)" stroke-width="1.4"/>
      <path d="M-57-40-49-1 61 1 61-42 31-58-19-58Z" :fill="paint('wall-depth')"/>
      <path d="M-55-39 31-53 61-40 61-27-55-28Z" :fill="paint('eaves-shadow')"/>
      <path d="M31-61 43-60 45-39 32-39Z" :fill="paint('stone')" stroke="var(--hh-wood)" stroke-width=".9"/>
      <path d="M29-62 45-62 46-58 30-58Z" fill="var(--hh-stone-light)"/>
      <path d="M33-54h9m-9 7h10m-5-10v4m2 5v6" stroke="var(--hh-stone-engraving)" stroke-width=".9" opacity=".75"/>
      <path d="M-69-38Q-42-52-25-78L-12-64 9-55 33-62 73-37 59-34 33-49 7-44-21-61-52-34Z" :fill="paint('roof')" stroke="var(--hh-wood)" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M-60-40-25-72-19-63M-49-43-21-61M-39-50-14-48M13-50 34-56 65-39M24-44 36-51 54-42" stroke="var(--hh-roof-light)" stroke-width="1.1" opacity=".8" fill="none"/>
      <path d="M-58-41-25-74-14-61 8-52M33-59 66-39" stroke="var(--hh-sky-light)" stroke-width=".9" opacity=".58" fill="none"/>
      <path d="M-50-42l9-7m-5 10 9-7m-2-7 6-6m3 8 4-6m-1-5 3-4M27-48l8-5m5 5 8 3m2 0 9 6M-21-32q7-3 14-1m16 9 5-1m22 14 10 2M-44-5l11-2m43 4 11-1m-44-17 4-4" stroke="var(--hh-wood)" stroke-width=".65" opacity=".76" fill="none"/>
      <path d="M-51-26-43-2M-24-48-20-3M5-43 7-2M34-48 33-1M58-32 56-2M-49-15 60-15M-48-3H60" stroke="var(--hh-wood)" stroke-width="1.8" opacity=".85" fill="none"/>
      <path d="M-48-26-26-43M-22-4 3-15M8-40 31-18M35-15 56-34" stroke="var(--hh-wood)" stroke-width="1.15" opacity=".7"/>
      <path d="M-57-38-67-36-60-19-51-17Z" :fill="paint('wall')" stroke="var(--hh-wood)" stroke-width="1.2"/>
      <g class="hh-night" :fill="paint('candle')">
        <ellipse cx="-40" cy="-23" rx="21" ry="19" opacity=".5"/>
        <ellipse cx="21" cy="-23" rx="19" ry="18" opacity=".43"/>
        <ellipse cx="46" cy="-22" rx="18" ry="18" opacity=".42"/>
      </g>
      <path d="M-47-31h14v16h-14ZM15-31h12v15H15ZM40-29h12v14H40Z" :fill="paint('window-glass')" stroke="var(--hh-wood)" stroke-width="2"/>
      <path d="M-48-15h16m45-1h16m9 1h16" stroke="var(--hh-stone-light)" stroke-width="1.05" opacity=".65"/>
      <path d="M-40-31v16m-7-8h14m54-8v15m-6-8h12m19-6v14m-6-7h12" stroke="var(--hh-wood)" stroke-width="1"/>
      <circle cx="-24" cy="-54" r="5" fill="var(--hh-window)" stroke="var(--hh-wood)" stroke-width="1.5"/>
      <path d="M-24-59v10m-5-5h10" stroke="var(--hh-wood)" stroke-width=".8"/>
      <path d="M-13 0v-18Q-4-29 5-18V0Z" fill="var(--hh-wood)" stroke="var(--hh-roof-light)" stroke-width="1"/>
      <path d="M-9-16v15m5-20v21m4-16v15" stroke="var(--hh-wall)" stroke-width=".8"/>
      <circle cx="1" cy="-8" r="1.3" fill="var(--hh-orb)"/>
      <path d="M-16 0H8L11 3h-30Z" fill="var(--hh-stone-light)"/>
      <path d="M-18 3H11l4 3h-36Z" fill="var(--hh-stone)"/>
    </g>
    <!-- Graveyard enclosed by irregular iron railings. -->
    <g class="hh-graveyard">
      <path d="M304 86Q346 78 399 85T464 85" stroke="var(--hh-wood)" stroke-width="1.4" fill="none"/>
      <path d="M313 91V71m12 18V69m12 17V68m12 17V67m12 18V67m12 19V68m12 19V69m12 19V70m12 20V71m12 20V72m12 19V72m12 19V71" stroke="var(--hh-wood)" stroke-width="1.2"/>
      <path d="M310 74 313 69 316 74M322 72 325 67 328 72M334 71 337 66 340 71M346 70 349 65 352 70M358 70 361 65 364 70M370 71 373 66 376 71M382 72 385 67 388 72M394 73 397 68 400 73M406 74 409 69 412 74M418 75 421 70 424 75M430 75 433 70 436 75M442 74 445 69 448 74" stroke="var(--hh-wood)" stroke-width=".9" fill="none"/>
      <use :href="href('grave')" transform="translate(330 95) rotate(-7) scale(.72)"/>
      <use :href="href('cross')" transform="translate(371 93) rotate(5) scale(.78)"/>
      <use :href="href('grave')" transform="translate(403 104) rotate(5) scale(1.02)"/>
      <use :href="href('grave')" transform="translate(452 95) rotate(-9) scale(.68)"/>
    </g>
    <!-- Thin low-lying mist is painted into the scene, not a screen blur. -->
    <path d="M0 86Q48 77 107 88T207 90T306 86T400 91T480 85V97Q410 103 343 95T190 101T68 94T0 99Z" :fill="paint('fog')" opacity=".8"/>
    <!-- Bare oaks frame the forest, with pumpkins set in the foreground. -->
    <g color="var(--hh-front-tree)">
      <use :href="href('bare-tree')" transform="translate(146 101) rotate(-7) scale(1.03)"/>
      <use :href="href('bare-tree')" transform="translate(471 105) rotate(5) scale(1.12)"/>
      <use :href="href('bare-tree')" transform="translate(34 94) scale(.91)"/>
    </g>
    <g class="hh-night" color="var(--hh-front-tree)">
      <use :href="href('bat')" transform="translate(302 17) scale(.78) rotate(-8)"/>
      <use :href="href('bat')" transform="translate(392 32) scale(.52) rotate(9)"/>
      <use :href="href('bat')" transform="translate(177 20) scale(.66) rotate(7)"/>
    </g>
    <g class="hh-day" stroke="var(--hh-mid-tree)" stroke-width="1.35" fill="none" stroke-linecap="round">
      <path d="M282 20q5-5 10 0 5-5 10 0m88 16q3-3 7 0 4-3 7 0m-240-20q4-4 8 0 4-4 8 0"/>
    </g>
    <g class="hh-pumpkins">
      <use :href="href('pumpkin-shape')" transform="translate(182 105) scale(.79)"/>
      <use :href="href('pumpkin-shape')" transform="translate(162 108) scale(.51)"/>
      <use :href="href('pumpkin-shape')" transform="translate(438 109) scale(.87)"/>
      <use :href="href('pumpkin-shape')" transform="translate(417 110) scale(.51)"/>
    </g>
    <g stroke="var(--hh-front-tree)" stroke-width=".9" fill="none" opacity=".78" stroke-linecap="round">
      <path d="M24 110l-5-7m5 7 2-10m-2 10 7-5M115 109l-4-8m4 8 3-6m13 6 5-6M201 110l-4-8m4 8 2-6m143 6-4-7m4 7 4-9m0 9 7-4M467 110l-3-7m3 7 5-6"/>
    </g>
    </g>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue'
const uid = 'hud-halloween-' + useId()
const id = (part: string) => uid + '-' + part
const href = (part: string) => '#' + id(part)
const paint = (part: string) => 'url(' + href(part) + ')'
// Fixed, deterministic transforms. No timers, animation or per-frame updates.
const farTrees = ['translate(8 77) scale(.65)','translate(29 73) scale(.79)','translate(52 76) scale(.58)','translate(73 75) scale(.91)','translate(104 74) scale(.73)','translate(122 76) scale(.88)','translate(153 74) scale(.62)','translate(174 75) scale(.89)','translate(199 76) scale(.66)','translate(221 73) scale(.91)','translate(270 75) scale(.66)','translate(297 73) scale(.84)','translate(318 72) scale(.74)','translate(340 72) scale(.88)','translate(365 73) scale(.58)','translate(391 75) scale(.88)','translate(421 73) scale(.66)','translate(446 73) scale(.85)','translate(474 73) scale(.92)']
const midTrees = ['translate(16 88) scale(1.08)','translate(58 85) scale(.95)','translate(79 88) scale(.76)','translate(112 85) scale(1.05)','translate(171 87) scale(.91)','translate(193 87) scale(1.02)','translate(302 86) scale(.98)','translate(328 86) scale(.65)','translate(387 85) scale(1.05)','translate(445 87) scale(.94)']
</script>
