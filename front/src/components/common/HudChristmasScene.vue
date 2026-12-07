<template>
  <!-- Winter village panorama drawn from vector geometry. No image or canvas.
       Reusable paths give dense detail with a small, static DOM. -->
  <svg class="hud-christmas-scene" viewBox="0 0 480 112" preserveAspectRatio="xMaxYMax meet"
    xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <defs>
      <!-- Baked lighting: soft contact occlusion, directional shadows and
           bounced light. These are SVG paint servers, not blur/filter passes. -->
      <radialGradient :id="id('contact')">
        <stop stop-color="var(--xc-occlusion)" stop-opacity=".84"/>
        <stop offset=".48" stop-color="var(--xc-occlusion)" stop-opacity=".48"/>
        <stop offset="1" stop-color="var(--xc-occlusion)" stop-opacity="0"/>
      </radialGradient>
      <linearGradient :id="id('cast')" x1="1" x2="0" y1="0" y2=".5">
        <stop stop-color="var(--xc-occlusion)" stop-opacity=".65"/>
        <stop offset=".42" stop-color="var(--xc-occlusion)" stop-opacity=".28"/>
        <stop offset="1" stop-color="var(--xc-occlusion)" stop-opacity="0"/>
      </linearGradient>
      <radialGradient :id="id('sky-light')" cx=".66" cy=".22" r=".73">
        <stop stop-color="var(--xc-sky-light)" stop-opacity=".37"/>
        <stop offset=".52" stop-color="var(--xc-sky-light)" stop-opacity=".13"/>
        <stop offset="1" stop-color="var(--xc-sky-light)" stop-opacity="0"/>
      </radialGradient>
      <radialGradient :id="id('ground-light')" cx=".52" cy=".15" r=".78">
        <stop stop-color="var(--xc-lamp-light)" stop-opacity=".70"/>
        <stop offset=".37" stop-color="var(--xc-lamp-light)" stop-opacity=".35"/>
        <stop offset="1" stop-color="var(--xc-lamp-light)" stop-opacity="0"/>
      </radialGradient>
      <linearGradient :id="id('wall-depth')" x1="0" y1="0" x2=".9" y2=".65">
        <stop stop-color="var(--xc-cabin-shadow)" stop-opacity=".42"/>
        <stop offset=".48" stop-color="var(--xc-cabin-shadow)" stop-opacity=".06"/>
        <stop offset="1" stop-color="var(--xc-cabin-rim)" stop-opacity=".18"/>
      </linearGradient>
      <linearGradient :id="id('eaves-shadow')" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="var(--xc-cabin-shadow)" stop-opacity=".78"/>
        <stop offset="1" stop-color="var(--xc-occlusion)" stop-opacity="0"/>
      </linearGradient>
      <!-- Each deposit is rounded independently: lit crown, soft middle,
           and a shaded underside that meets the needles. -->
      <linearGradient :id="id('branch-snow')" x1=".62" y1="0" x2=".35" y2="1">
        <stop stop-color="var(--xc-snow-hi)"/>
        <stop offset=".27" stop-color="var(--xc-snow-hi)"/>
        <stop offset=".62" stop-color="var(--xc-snow)"/>
        <stop offset="1" stop-color="var(--xc-snow-shadow)"/>
      </linearGradient>
      <linearGradient :id="id('pine-bough')" x1=".5" y1="0" x2=".5" y2="1">
        <stop stop-color="var(--xc-fir-light)"/>
        <stop offset=".46" stop-color="var(--xc-fir)"/>
        <stop offset="1" stop-color="var(--xc-fir-shadow)"/>
      </linearGradient>
      <radialGradient :id="id('snow-round')" cx=".66" cy=".24" r=".78">
        <stop stop-color="var(--xc-snow-hi)"/>
        <stop offset=".5" stop-color="var(--xc-snow)"/>
        <stop offset=".88" stop-color="var(--xc-snow-shadow)"/>
        <stop offset="1" stop-color="var(--xc-snow)"/>
      </radialGradient>
      <radialGradient :id="id('bauble-red')" cx=".68" cy=".24" r=".75">
        <stop stop-color="var(--xc-red-light)"/>
        <stop offset=".54" stop-color="var(--xc-red)"/>
        <stop offset="1" stop-color="var(--xc-wood-dark)"/>
      </radialGradient>
      <radialGradient :id="id('bauble-gold')" cx=".65" cy=".22" r=".82">
        <stop stop-color="var(--xc-window)"/>
        <stop offset=".42" stop-color="var(--xc-gold)"/>
        <stop offset="1" stop-color="var(--xc-wood)"/>
      </radialGradient>
      <linearGradient :id="id('fade')" x1="0" x2="1" y1="0" y2="0">
        <stop stop-color="white" stop-opacity="0"/>
        <stop offset=".13" stop-color="white" stop-opacity=".28"/>
        <stop offset=".29" stop-color="white"/>
        <stop offset=".97" stop-color="white"/>
        <stop offset="1" stop-color="white" stop-opacity=".16"/>
      </linearGradient>
      <mask :id="id('mask')" maskUnits="userSpaceOnUse" x="0" y="0" width="480" height="112">
        <rect width="480" height="112" :fill="paint('fade')"/>
      </mask>
      <linearGradient :id="id('sky')" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="var(--xc-sky-top)"/>
        <stop offset=".72" stop-color="var(--xc-sky-bottom)"/>
        <stop offset="1" stop-color="var(--xc-horizon)"/>
      </linearGradient>
      <radialGradient :id="id('glow')">
        <stop stop-color="var(--xc-light)" stop-opacity=".76"/>
        <stop offset=".34" stop-color="var(--xc-light)" stop-opacity=".31"/>
        <stop offset="1" stop-color="var(--xc-light)" stop-opacity="0"/>
      </radialGradient>
      <linearGradient :id="id('snowbank')" x1="0" y1="0" x2=".15" y2="1">
        <stop stop-color="var(--xc-snow-hi)"/>
        <stop offset=".48" stop-color="var(--xc-snow)"/>
        <stop offset="1" stop-color="var(--xc-snow-shadow)"/>
      </linearGradient>
      <linearGradient :id="id('pine')" x1="0" y1="0" x2="1" y2=".5">
        <stop stop-color="var(--xc-fir-shadow)"/>
        <stop offset=".42" stop-color="var(--xc-fir-light)"/>
        <stop offset="1" stop-color="var(--xc-fir)"/>
      </linearGradient>
      <linearGradient :id="id('timber')" x1=".85" y1="0" x2=".1" y2="1">
        <stop stop-color="var(--xc-cabin-light)"/>
        <stop offset=".44" stop-color="var(--xc-cabin-mid)"/>
        <stop offset="1" stop-color="var(--xc-cabin-shadow)"/>
      </linearGradient>
      <!-- Rounded cedar logs and static end-grain geometry. -->
      <linearGradient :id="id('log-cylinder')" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="var(--xc-cabin-shadow)"/>
        <stop offset=".15" stop-color="var(--xc-cabin-light)"/>
        <stop offset=".37" stop-color="var(--xc-cabin-rim)"/>
        <stop offset=".63" stop-color="var(--xc-cabin-mid)"/>
        <stop offset="1" stop-color="var(--xc-cabin-shadow)"/>
      </linearGradient>
      <pattern :id="id('cedar-logs')" patternUnits="userSpaceOnUse" width="39" height="14">
        <rect width="39" height="7" :fill="paint('log-cylinder')"/>
        <rect y="7" width="39" height="7" :fill="paint('log-cylinder')" opacity=".93"/>
        <g fill="none" stroke="var(--xc-cabin-grain)" stroke-linecap="round">
          <path d="M1 2.8Q8 1.7 13 2.8T24 2.9T37 2.4M4 4.6q6-1 14-.2m8 .4 11-.6M0 9.8q9-1 17 0t21 .1M2 12q5-1 12-.4m10 .2q5-.7 12 0" stroke-width=".45" opacity=".78"/>
          <ellipse cx="20" cy="10.4" rx="3.1" ry=".8" stroke-width=".43"/>
          <path d="M18 10.5q2.2-.8 4.2 0" stroke-width=".35"/>
        </g>
        <path d="M1 1.3h11m4 .3h10M7 8.5h10m9 .4h10" stroke="var(--xc-cabin-rim)" stroke-width=".45" stroke-linecap="round" opacity=".8"/>
      </pattern>
      <radialGradient :id="id('log-end')" cx=".64" cy=".28" r=".8">
        <stop stop-color="var(--xc-cabin-rim)"/>
        <stop offset=".54" stop-color="var(--xc-cabin-light)"/>
        <stop offset="1" stop-color="var(--xc-cabin-grain)"/>
      </radialGradient>
      <linearGradient :id="id('window')" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="var(--xc-window)"/>
        <stop offset="1" stop-color="var(--xc-window-shadow)"/>
      </linearGradient>
      <linearGradient :id="id('red')" x1="0" y1="0" x2=".7" y2="1">
        <stop stop-color="var(--xc-red-light)"/><stop offset="1" stop-color="var(--xc-red)"/>
      </linearGradient>
      <linearGradient :id="id('ice')" x1="0" y1="0" x2=".8" y2="1">
        <stop stop-color="var(--xc-snow-hi)"/><stop offset="1" stop-color="var(--xc-snow-shadow)"/>
      </linearGradient>

      <!-- The far forest and detailed foreground fir share reusable shapes. -->
      <path :id="id('distant-fir')" d="M-2 0V-6L-14-4-8-13-11-12-5-23-8-21 0-42 8-21 5-23 11-12 8-13 14-4 2-6V0Z" fill="currentColor"/>
      <g :id="id('snow-fir')" class="xc-organic-fir">
        <path d="M-3 4Q-2-30-1-61H1Q2-26 3 4Z" fill="var(--xc-wood)"/>
        <!-- Irregular central foliage; the individual boughs below define the outer crown. -->
        <path d="M0-69Q-2-61-6-57L-4-55-11-47-8-48-16-37-12-38-23-25-16-28-29-13-22-15-33-3Q-18-1-10-6Q0 2 10-6Q23-1 34-4L25-15 31-12 19-28 24-25 13-39 17-36 8-49 11-47 4-57 6-56Q2-63 0-69Z" :fill="paint('pine')"/>
        <g class="xc-fir-bough">
        <path d="M0 -18 C-8.74 -22.27 -23.56 -18.37 -38 -5 Q-34.58 -7.52 -31.16 -9.66 L-34.2 -3.65 Q-28.88 -9.4 -24.7 -12.02 L-27.36 -6.87 Q-21.66 -11.75 -17.48 -13.45 L-19.38 -9.9 Q-12.16 -12.29 -8.36 -13.59 L-9.88 -11.27 Q-1.52 -10.7 0 -14.32Z" :fill="paint('pine')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M-6.08 -17.67Q-9.12 -16.16 -11.78 -13.82 M-11.21 -17.25Q-14.25 -16.15 -16.91 -13.72 M-16.34 -15.73Q-19.38 -14.94 -22.04 -12.37 M-21.47 -16.08Q-24.51 -12.45 -27.17 -8.21 M-26.6 -12.05Q-29.64 -8.79 -32.3 -4.52 M-31.73 -6.92Q-34.77 -4.14 -37.43 0" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M-6.08 -18.39Q-7.79 -17.66 -9.88 -17.35 M-16.34 -18.53Q-18.05 -17.05 -20.14 -15.77 M-26.6 -13.81Q-28.31 -11.52 -30.4 -9.27" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M-4.56 -19.11 C-6.82 -17.32 -8.28 -17.29 -9.08 -18.27 Q-10.41 -19.23 -11.61 -17.94 Q-13.07 -16.95 -14.53 -18.58 Q-16.4 -17.07 -17.86 -19.24 L-17.46 -16.47 Q-15.2 -16.61 -14.53 -17.32 Q-12.67 -15.68 -11.61 -16.92 Q-9.88 -17.94 -9.08 -17.22 Q-7.09 -16.01 -4.56 -19.11Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M-4.56 -19.28 C-5.09 -21.37 -6.16 -22.87 -7.62 -23.04 Q-9.48 -24.64 -11.08 -23.58 Q-13.07 -23.34 -14.27 -22.62 C-16 -22.83 -17.59 -20.61 -17.86 -19.34 C-17.19 -17.42 -15.86 -17.55 -14.53 -19.12 Q-13.07 -17.32 -11.48 -18.35 Q-10.28 -19.63 -8.82 -18.58 C-7.22 -16.99 -5.22 -17.59 -4.56 -19.28Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M-7.09 -22.24Q-9.08 -23.75 -10.68 -23.09 M-12.67 -22.85Q-14.14 -22.5 -15.47 -21.77" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.52" stroke-linecap="round" opacity=".66"/>
        <path d="M-19.76 -18.61 C-21.5 -16.43 -22.63 -15.69 -23.25 -15.96 Q-24.27 -15.95 -25.2 -14.49 Q-26.33 -13.1 -27.46 -13.49 Q-28.89 -11.59 -30.02 -12.28 L-29.71 -10.7 Q-27.97 -11.85 -27.46 -12.64 Q-26.02 -12.43 -25.2 -13.8 Q-23.86 -15.34 -23.25 -15.25 Q-21.71 -15.41 -19.76 -18.61Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M-19.76 -18.78 C-20.17 -19.99 -20.99 -20.64 -22.12 -19.9 Q-23.56 -20.07 -24.79 -18.56 Q-26.33 -17.79 -27.25 -16.36 C-28.58 -15.68 -29.81 -13.45 -30.02 -12.38 C-29.51 -11.47 -28.48 -12.17 -27.46 -13.86 Q-26.33 -13.17 -25.1 -14.83 Q-24.17 -16.29 -23.04 -16.3 C-21.81 -16.01 -20.27 -17.38 -19.76 -18.78Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M-21.71 -19.62Q-23.25 -19.66 -24.48 -18.43 M-26.02 -17.29Q-27.15 -16.34 -28.17 -15.21" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.39" stroke-linecap="round" opacity=".66"/>
        </g>
        <g class="xc-fir-bough">
        <path d="M0 -15 C9.2 -19.49 24.8 -16.91 40 -6 Q36.4 -7.84 32.8 -9.35 L36 -3.89 Q30.4 -8.71 26 -10.71 L28.8 -5.95 Q22.8 -10.05 18.4 -11.3 L20.4 -7.94 Q12.8 -9.7 8.8 -10.78 L10.4 -8.54 Q1.6 -7.71 0 -11.32Z" :fill="paint('pine-bough')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M6.4 -14.77Q9.6 -13.39 12.4 -11.2 M11.8 -14.6Q15 -13.71 17.8 -11.51 M17.2 -13.47Q20.4 -12.98 23.2 -10.71 M22.6 -14.35Q25.8 -11.12 28.6 -7.26 M28 -11.01Q31.2 -8.22 34 -4.41 M33.4 -6.7Q36.6 -4.49 39.4 -0.88" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M6.4 -15.49Q8.2 -14.83 10.4 -14.62 M17.2 -16.27Q19 -14.96 21.2 -13.89 M28 -12.77Q29.8 -10.74 32 -8.83" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M3.2 -15.71 C5.38 -14.8 6.78 -14.95 7.55 -15.74 Q8.83 -16.59 9.98 -15.83 Q11.39 -15.32 12.8 -16.66 Q14.59 -15.84 16 -17.47 L15.62 -15.57 Q13.44 -15.36 12.8 -15.77 Q11.01 -14.37 9.98 -15.11 Q8.32 -15.61 7.55 -15 Q5.63 -13.91 3.2 -15.71Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M3.2 -15.88 C3.71 -17.46 4.74 -18.78 6.14 -18.93 Q7.94 -20.28 9.47 -19.74 Q11.39 -20.21 12.54 -19.48 C14.21 -19.86 15.74 -18.51 16 -17.57 C15.36 -16.2 14.08 -16.11 12.8 -17.04 Q11.39 -15.39 9.86 -16.1 Q8.7 -16.85 7.3 -15.93 C5.76 -14.61 3.84 -14.81 3.2 -15.88Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M5.63 -18.3Q7.55 -19.61 9.09 -19.34 M11.01 -19.43Q12.42 -19.38 13.7 -19.04" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.41" stroke-linecap="round" opacity=".66"/>
        <path d="M18.4 -17.19 C21.26 -14.42 23.1 -13.59 24.11 -14.06 Q25.79 -14.16 27.3 -12.2 Q29.15 -10.33 31 -10.9 Q33.35 -8.26 35.2 -9.33 L34.7 -7 Q31.84 -8.62 31 -9.72 Q28.65 -9.39 27.3 -11.24 Q25.12 -13.27 24.11 -13.07 Q21.59 -13.05 18.4 -17.19Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M18.4 -17.36 C19.07 -19.09 20.42 -20.37 22.26 -19.37 Q24.62 -19.81 26.63 -17.84 Q29.15 -17.37 30.66 -14.89 C32.85 -13.94 34.86 -10.82 35.2 -9.43 C34.36 -8.07 32.68 -9.06 31 -11.42 Q29.15 -10.17 27.14 -12.67 Q25.62 -14.62 23.78 -14.5 C21.76 -13.89 19.24 -15.47 18.4 -17.36Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M21.59 -18.9Q24.11 -19.21 26.13 -17.63 M28.65 -16.14Q30.5 -14.86 32.18 -13.3" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.52" stroke-linecap="round" opacity=".66"/>
        </g>
        <g class="xc-fir-bough">
        <path d="M-1 -27 C-8.36 -30.96 -20.84 -27.35 -33 -15 Q-30.12 -17.33 -27.24 -19.3 L-29.8 -13.75 Q-25.32 -19.06 -21.8 -21.48 L-24.04 -16.72 Q-19.24 -21.23 -15.72 -22.8 L-17.32 -19.51 Q-11.24 -21.72 -8.04 -22.92 L-9.32 -20.77 Q-2.28 -20.25 -1 -23.6Z" :fill="paint('pine-bough')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M-6.12 -26.69Q-8.68 -25.3 -10.92 -23.13 M-10.44 -26.31Q-13 -25.29 -15.24 -23.04 M-14.76 -24.9Q-17.32 -24.17 -19.56 -21.8 M-19.08 -25.23Q-21.64 -21.88 -23.88 -17.96 M-23.4 -21.51Q-25.96 -18.49 -28.2 -14.55 M-27.72 -16.76Q-30.28 -14.2 -32.52 -10.37" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M-6.12 -27.36Q-7.56 -26.69 -9.32 -26.4 M-14.76 -27.49Q-16.2 -26.13 -17.96 -24.94 M-23.4 -23.14Q-24.84 -21.02 -26.6 -18.94" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M-4.84 -28 C-7.89 -26.15 -9.86 -26.06 -10.93 -27.05 Q-12.72 -27.88 -14.34 -26.18 Q-16.31 -24.61 -18.28 -25.76 Q-20.79 -23.13 -22.76 -24.6 L-22.22 -21.82 Q-19.18 -23.29 -18.28 -24.39 Q-15.77 -23.38 -14.34 -25.07 Q-12.01 -26.57 -10.93 -25.91 Q-8.24 -24.72 -4.84 -28Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M-4.84 -28.17 C-5.56 -30.47 -6.99 -32.62 -8.96 -32.36 Q-11.47 -33.93 -13.62 -32.46 Q-16.31 -32.75 -17.92 -30.29 C-20.25 -29.63 -22.4 -26.24 -22.76 -24.7 C-21.86 -23.03 -20.07 -23.96 -18.28 -26.35 Q-16.31 -24.43 -14.16 -26.66 Q-12.55 -28.34 -10.57 -27.42 C-8.42 -25.78 -5.74 -26.38 -4.84 -28.17Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M-8.24 -31.5Q-10.93 -33.01 -13.08 -32.02 M-15.77 -31.18Q-17.74 -30.22 -19.53 -28.77" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.52" stroke-linecap="round" opacity=".66"/>
        </g>
        <g class="xc-fir-bough">
        <path d="M2 -26 C9.13 -29.46 21.22 -25.81 33 -14 Q30.21 -16.3 27.42 -18.26 L29.9 -13.13 Q25.56 -18.17 22.15 -20.53 L24.32 -16.16 Q19.67 -20.43 16.26 -21.98 L17.81 -18.98 Q11.92 -21.16 8.82 -22.3 L10.06 -20.36 Q3.24 -19.98 2 -22.96Z" :fill="paint('pine')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M6.96 -25.69Q9.44 -24.41 11.61 -22.43 M11.15 -25.27Q13.63 -24.3 15.8 -22.22 M15.33 -23.89Q17.81 -23.14 19.98 -20.92 M19.52 -24.01Q22 -20.89 24.17 -17.27 M23.7 -20.47Q26.18 -17.62 28.35 -13.96 M27.89 -15.97Q30.37 -13.5 32.54 -9.91" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M6.96 -26.29Q8.36 -25.67 10.06 -25.38 M15.33 -26.2Q16.73 -24.93 18.43 -23.8 M23.7 -21.92Q25.1 -19.95 26.8 -17.98" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M9.44 -27.49 C11.28 -25.57 12.48 -25.28 13.13 -25.99 Q14.21 -26.58 15.19 -25.2 Q16.38 -24.03 17.58 -25.17 Q19.1 -23.45 20.29 -25.02 L19.96 -22.7 Q18.12 -23.29 17.58 -24.06 Q16.06 -22.99 15.19 -24.3 Q13.78 -25.54 13.13 -25.06 Q11.5 -24.37 9.44 -27.49Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M9.44 -27.66 C9.87 -29.43 10.74 -30.58 11.94 -30.47 Q13.45 -31.53 14.76 -30.28 Q16.38 -29.67 17.36 -28.79 C18.77 -28.61 20.07 -26.33 20.29 -25.12 C19.75 -23.6 18.66 -23.98 17.58 -25.65 Q16.38 -24.36 15.08 -25.59 Q14.11 -26.96 12.91 -26.32 C11.61 -25.2 9.98 -26.08 9.44 -27.66Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M11.5 -29.86Q13.13 -30.82 14.43 -29.93 M16.06 -29.32Q17.25 -28.71 18.34 -27.79" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.51" stroke-linecap="round" opacity=".66"/>
        <path d="M22.15 -23.87 C23.36 -22.16 24.15 -21.43 24.57 -21.49 Q25.29 -21.29 25.93 -20.13 Q26.71 -18.99 27.5 -19.06 Q28.5 -17.55 29.28 -17.72 L29.07 -16.81 Q27.85 -17.87 27.5 -18.49 Q26.5 -18.6 25.93 -19.67 Q25 -20.96 24.57 -21.01 Q23.5 -21.43 22.15 -23.87Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M22.15 -24.04 C22.44 -24.83 23.01 -25.1 23.79 -24.37 Q24.79 -24.2 25.64 -22.95 Q26.71 -22.15 27.35 -21.03 C28.28 -20.35 29.14 -18.65 29.28 -17.82 C28.92 -17.36 28.21 -18 27.5 -19.31 Q26.71 -19.04 25.86 -20.38 Q25.22 -21.54 24.43 -21.76 C23.58 -21.81 22.51 -23.05 22.15 -24.04Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M23.5 -24.27Q24.57 -23.99 25.43 -22.92 M26.5 -21.87Q27.28 -21.03 28 -20.1" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.26" stroke-linecap="round" opacity=".66"/>
        </g>
        <g class="xc-fir-bough">
        <path d="M-1 -37 C-6.52 -40.26 -15.88 -36.93 -25 -26 Q-22.84 -28.12 -20.68 -29.91 L-22.6 -25.13 Q-19.24 -29.8 -16.6 -31.97 L-18.28 -27.9 Q-14.68 -31.85 -12.04 -33.28 L-13.24 -30.48 Q-8.68 -32.48 -6.28 -33.53 L-7.24 -31.72 Q-1.96 -31.34 -1 -34.15Z" :fill="paint('pine-bough')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M-4.84 -36.72Q-6.76 -35.52 -8.44 -33.67 M-8.08 -36.34Q-10 -35.44 -11.68 -33.5 M-11.32 -35.07Q-13.24 -34.39 -14.92 -32.32 M-14.56 -35.21Q-16.48 -32.32 -18.16 -28.94 M-17.8 -31.94Q-19.72 -29.3 -21.4 -25.89 M-21.04 -27.76Q-22.96 -25.48 -24.64 -22.15" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M-4.84 -37.28Q-5.92 -36.7 -7.24 -36.43 M-11.32 -37.24Q-12.4 -36.06 -13.72 -35.01 M-17.8 -33.3Q-18.88 -31.47 -20.2 -29.64" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M-4.6 -37.98 C-6.48 -36.6 -7.69 -36.49 -8.35 -37.2 Q-9.46 -37.79 -10.45 -36.58 Q-11.67 -35.49 -12.88 -36.43 Q-14.43 -34.67 -15.64 -35.82 L-15.31 -33.84 Q-13.43 -34.68 -12.88 -35.43 Q-11.33 -34.57 -10.45 -35.77 Q-9.02 -36.84 -8.35 -36.36 Q-6.7 -35.55 -4.6 -37.98Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M-4.6 -38.15 C-5.04 -39.84 -5.92 -41.19 -7.14 -41.1 Q-8.68 -42.21 -10.01 -41.14 Q-11.67 -41 -12.66 -39.71 C-14.09 -39.38 -15.42 -37.08 -15.64 -35.92 C-15.09 -34.69 -13.98 -35.23 -12.88 -36.86 Q-11.67 -35.57 -10.34 -36.92 Q-9.35 -38.13 -8.13 -37.47 C-6.81 -36.32 -5.15 -36.85 -4.6 -38.15Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M-6.7 -40.49Q-8.35 -41.54 -9.68 -40.82 M-11.33 -40.27Q-12.55 -39.65 -13.65 -38.7" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.46" stroke-linecap="round" opacity=".66"/>
        </g>
        <g class="xc-fir-bough">
        <path d="M1 -35 C6.75 -38.61 16.5 -36.28 26 -27 Q23.75 -28.61 21.5 -29.95 L23.5 -25.42 Q20 -29.49 17.25 -31.22 L19 -27.29 Q15.25 -30.75 12.5 -31.85 L13.75 -29.08 Q9 -30.62 6.5 -31.54 L7.5 -29.7 Q2 -29.07 1 -32.01Z" :fill="paint('pine-bough')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M5 -34.79Q7 -33.65 8.75 -31.85 M8.38 -34.61Q10.38 -33.86 12.13 -32.03 M11.75 -33.63Q13.75 -33.18 15.5 -31.28 M15.13 -34.26Q17.13 -31.56 18.88 -28.36 M18.5 -31.42Q20.5 -29.07 22.25 -25.9 M21.88 -27.78Q23.88 -25.88 25.63 -22.86" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M5 -35.38Q6.13 -34.83 7.5 -34.64 M11.75 -35.9Q12.88 -34.81 14.25 -33.91 M18.5 -32.85Q19.63 -31.16 21 -29.55" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M4 -35.87 C5.27 -35.07 6.1 -35.12 6.55 -35.74 Q7.3 -36.38 7.98 -35.69 Q8.8 -35.2 9.63 -36.26 Q10.68 -35.51 11.5 -36.76 L11.27 -35.25 Q10 -35.16 9.63 -35.52 Q8.57 -34.43 7.98 -35.09 Q7 -35.59 6.55 -35.12 Q5.42 -34.31 4 -35.87Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M4 -36.04 C4.3 -37.37 4.9 -38.54 5.72 -38.47 Q6.77 -39.51 7.68 -38.98 Q8.8 -39.6 9.47 -38.62 C10.45 -38.87 11.35 -37.7 11.5 -36.86 C11.13 -35.79 10.38 -35.76 9.63 -36.58 Q8.8 -35.1 7.9 -35.93 Q7.22 -36.61 6.4 -35.91 C5.5 -34.89 4.38 -35.15 4 -36.04Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M5.42 -37.97Q6.55 -38.96 7.45 -38.67 M8.57 -38.65Q9.4 -38.54 10.15 -38.21" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.34" stroke-linecap="round" opacity=".66"/>
        <path d="M13 -36.44 C14.28 -34.26 15.1 -33.7 15.55 -34.19 Q16.3 -34.48 16.98 -33.03 Q17.8 -31.75 18.63 -32.58 Q19.68 -30.84 20.5 -32.1 L20.28 -30.08 Q19 -30.82 18.63 -31.59 Q17.57 -30.88 16.98 -32.22 Q16 -33.64 15.55 -33.35 Q14.43 -33.12 13 -36.44Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M13 -36.61 C13.3 -38.11 13.9 -38.91 14.73 -38.51 Q15.77 -39.1 16.68 -37.69 Q17.8 -36.83 18.48 -35.88 C19.45 -35.53 20.35 -33.34 20.5 -32.2 C20.13 -30.9 19.38 -31.37 18.63 -33.02 Q17.8 -32.05 16.9 -33.4 Q16.23 -34.84 15.4 -34.53 C14.5 -33.85 13.38 -35.06 13 -36.61Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M14.43 -38.06Q15.55 -38.54 16.45 -37.44 M17.57 -36.57Q18.4 -35.82 19.15 -34.84" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.46" stroke-linecap="round" opacity=".66"/>
        </g>
        <g class="xc-fir-bough">
        <path d="M0 -46 C-4.14 -48.75 -11.16 -46.03 -18 -37 Q-16.38 -38.74 -14.76 -40.21 L-16.2 -36.23 Q-13.68 -40.09 -11.7 -41.88 L-12.96 -38.48 Q-10.26 -41.76 -8.28 -42.93 L-9.18 -40.59 Q-5.76 -42.23 -3.96 -43.1 L-4.68 -41.59 Q-0.72 -41.25 0 -43.61Z" :fill="paint('pine')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M-2.88 -45.77Q-4.32 -44.77 -5.58 -43.23 M-5.31 -45.47Q-6.75 -44.72 -8.01 -43.11 M-7.74 -44.42Q-9.18 -43.87 -10.44 -42.15 M-10.17 -44.57Q-11.61 -42.17 -12.87 -39.36 M-12.6 -41.87Q-14.04 -39.68 -15.3 -36.84 M-15.03 -38.41Q-16.47 -36.53 -17.73 -33.77" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M-2.88 -46.24Q-3.69 -45.76 -4.68 -45.54 M-7.74 -46.24Q-8.55 -45.26 -9.54 -44.39 M-12.6 -43.01Q-13.41 -41.48 -14.4 -39.98" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M-2.88 -46.82 C-4.62 -45.72 -5.75 -45.56 -6.37 -46.1 Q-7.39 -46.47 -8.32 -45.27 Q-9.45 -44.08 -10.58 -44.55 Q-12.01 -42.56 -13.14 -43.04 L-12.83 -41.53 Q-11.09 -42.89 -10.58 -43.7 Q-9.14 -43.37 -8.32 -44.58 Q-6.98 -45.72 -6.37 -45.39 Q-4.83 -44.81 -2.88 -46.82Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M-2.88 -46.99 C-3.29 -48.48 -4.11 -49.49 -5.24 -49.52 Q-6.68 -50.34 -7.91 -49.24 Q-9.45 -48.4 -10.37 -47.41 C-11.7 -46.67 -12.93 -44.25 -13.14 -43.14 C-12.63 -42.33 -11.6 -43.18 -10.58 -44.91 Q-9.45 -44.33 -8.22 -45.58 Q-7.29 -46.78 -6.16 -46.36 C-4.93 -45.46 -3.39 -45.93 -2.88 -46.99Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M-4.83 -49.02Q-6.37 -49.81 -7.6 -49.02 M-9.14 -48.22Q-10.27 -47.38 -11.29 -46.24" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.39" stroke-linecap="round" opacity=".66"/>
        </g>
        <g class="xc-fir-bough">
        <path d="M1 -45 C4.91 -47.68 11.54 -45.28 18 -37 Q16.47 -38.56 14.94 -39.87 L16.3 -36.14 Q13.92 -39.7 12.05 -41.31 L13.24 -38.11 Q10.69 -41.13 8.82 -42.19 L9.67 -39.97 Q6.44 -41.44 4.74 -42.25 L5.42 -40.8 Q1.68 -40.44 1 -42.7Z" :fill="paint('pine-bough')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M3.72 -44.79Q5.08 -43.86 6.27 -42.4 M6.02 -44.54Q7.38 -43.86 8.57 -42.35 M8.31 -43.6Q9.67 -43.12 10.86 -41.52 M10.61 -43.84Q11.96 -41.59 13.16 -38.95 M12.9 -41.35Q14.26 -39.32 15.45 -36.67 M15.2 -38.16Q16.55 -36.44 17.75 -33.87" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M3.72 -45.24Q4.49 -44.79 5.42 -44.6 M8.31 -45.35Q9.08 -44.44 10.01 -43.64 M12.9 -42.45Q13.67 -41.02 14.6 -39.63" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M5.25 -46.13 C6.23 -45.14 6.87 -44.97 7.22 -45.4 Q7.79 -45.75 8.31 -44.92 Q8.95 -44.2 9.59 -44.86 Q10.39 -43.79 11.03 -44.55 L10.86 -43.31 Q9.87 -43.72 9.59 -44.19 Q8.78 -43.58 8.31 -44.38 Q7.56 -45.13 7.22 -44.85 Q6.35 -44.42 5.25 -46.13Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M5.25 -46.3 C5.48 -47.44 5.94 -48.25 6.58 -48.09 Q7.39 -48.73 8.08 -47.97 Q8.95 -47.87 9.47 -47.04 C10.22 -46.9 10.91 -45.49 11.03 -44.65 C10.74 -43.86 10.16 -44.12 9.59 -45.15 Q8.95 -44.25 8.26 -45.15 Q7.74 -45.98 7.1 -45.6 C6.41 -44.93 5.54 -45.43 5.25 -46.3Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M6.35 -47.72Q7.22 -48.3 7.91 -47.76 M8.78 -47.38Q9.41 -46.99 9.99 -46.42" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.31" stroke-linecap="round" opacity=".66"/>
        </g>
        <g class="xc-fir-bough">
        <path d="M0 -55 C-2.76 -57.48 -7.44 -55.39 -12 -48 Q-10.92 -49.37 -9.84 -50.52 L-10.8 -47.14 Q-9.12 -50.33 -7.8 -51.76 L-8.64 -48.85 Q-6.84 -51.56 -5.52 -52.49 L-6.12 -50.46 Q-3.84 -51.77 -2.64 -52.49 L-3.12 -51.16 Q-0.48 -50.8 0 -52.88Z" :fill="paint('pine-bough')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M-1.92 -54.82Q-2.88 -53.97 -3.72 -52.64 M-3.54 -54.61Q-4.5 -54 -5.34 -52.63 M-5.16 -53.78Q-6.12 -53.36 -6.96 -51.92 M-6.78 -54.05Q-7.74 -52.01 -8.58 -49.61 M-8.4 -51.81Q-9.36 -49.99 -10.2 -47.59 M-10.02 -48.96Q-10.98 -47.43 -11.82 -45.11" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M-1.92 -55.23Q-2.46 -54.83 -3.12 -54.66 M-5.16 -55.39Q-5.7 -54.56 -6.36 -53.85 M-8.4 -52.83Q-8.94 -51.54 -9.6 -50.29" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M-2.04 -55.76 C-3.02 -55.06 -3.65 -54.99 -4 -55.43 Q-4.57 -55.79 -5.09 -54.98 Q-5.73 -54.24 -6.36 -54.75 Q-7.17 -53.52 -7.8 -53.99 L-7.63 -52.9 Q-6.65 -53.61 -6.36 -54.12 Q-5.55 -53.68 -5.09 -54.47 Q-4.34 -55.2 -4 -54.91 Q-3.13 -54.4 -2.04 -55.76Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M-2.04 -55.93 C-2.27 -57.08 -2.73 -58.04 -3.36 -57.9 Q-4.17 -58.58 -4.86 -57.88 Q-5.73 -57.98 -6.24 -56.83 C-6.99 -56.51 -7.68 -54.93 -7.8 -54.09 C-7.51 -53.46 -6.94 -53.9 -6.36 -55.02 Q-5.73 -54.16 -5.04 -55.21 Q-4.52 -56 -3.88 -55.61 C-3.19 -54.89 -2.33 -55.19 -2.04 -55.93Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M-3.13 -57.51Q-4 -58.17 -4.69 -57.68 M-5.55 -57.27Q-6.19 -56.8 -6.76 -56.12" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.29" stroke-linecap="round" opacity=".66"/>
        </g>
        <g class="xc-fir-bough">
        <path d="M0 -54 C2.53 -56.29 6.82 -54.51 11 -48 Q10.01 -49.18 9.02 -50.18 L9.9 -47.14 Q8.36 -49.96 7.15 -51.21 L7.92 -48.59 Q6.27 -50.99 5.06 -51.79 L5.61 -49.96 Q3.52 -51.09 2.42 -51.72 L2.86 -50.52 Q0.44 -50.17 0 -52.07Z" :fill="paint('pine')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M1.76 -53.85Q2.64 -53.08 3.41 -51.88 M3.25 -53.68Q4.13 -53.15 4.9 -51.92 M4.73 -52.96Q5.61 -52.61 6.38 -51.32 M6.22 -53.25Q7.1 -51.43 7.87 -49.28 M7.7 -51.28Q8.58 -49.66 9.35 -47.52 M9.19 -48.76Q10.07 -47.41 10.84 -45.35" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M1.76 -54.22Q2.26 -53.86 2.86 -53.71 M4.73 -54.43Q5.23 -53.69 5.83 -53.06 M7.7 -52.21Q8.2 -51.06 8.8 -49.95" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M1.43 -54.48 C2.66 -53.87 3.46 -53.82 3.9 -54.28 Q4.62 -54.59 5.28 -53.63 Q6.08 -52.65 6.88 -52.93 Q7.89 -51.21 8.69 -51.35 L8.47 -50.29 Q7.24 -51.58 6.88 -52.26 Q5.86 -52.12 5.28 -53.09 Q4.33 -54 3.9 -53.72 Q2.81 -53.18 1.43 -54.48Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M1.43 -54.65 C1.72 -55.9 2.3 -56.78 3.1 -56.89 Q4.12 -57.6 4.99 -56.75 Q6.08 -56.04 6.73 -55.19 C7.67 -54.47 8.54 -52.4 8.69 -51.45 C8.33 -50.95 7.6 -51.74 6.88 -53.22 Q6.08 -52.85 5.21 -53.88 Q4.55 -54.82 3.75 -54.47 C2.88 -53.69 1.79 -53.91 1.43 -54.65Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M2.81 -56.47Q3.9 -57.17 4.77 -56.58 M5.86 -55.92Q6.66 -55.18 7.38 -54.18" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.31" stroke-linecap="round" opacity=".66"/>
        </g>
        <g class="xc-fir-bough">
        <path d="M1 -14 C-2.68 -17.25 -8.92 -14.56 -15 -5 Q-13.56 -6.76 -12.12 -8.25 L-13.4 -3.85 Q-11.16 -7.98 -9.4 -9.83 L-10.52 -6.04 Q-8.12 -9.55 -6.36 -10.75 L-7.16 -8.12 Q-4.12 -9.8 -2.52 -10.73 L-3.16 -9 Q0.36 -8.53 1 -11.24Z" :fill="paint('pine-bough')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M-1.56 -13.77Q-2.84 -12.66 -3.96 -10.93 M-3.72 -13.5Q-5 -12.72 -6.12 -10.94 M-5.88 -12.43Q-7.16 -11.9 -8.28 -10.03 M-8.04 -12.8Q-9.32 -10.15 -10.44 -7.04 M-10.2 -9.91Q-11.48 -7.55 -12.6 -4.43 M-12.36 -6.21Q-13.64 -4.23 -14.76 -1.23" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M-1.56 -14.31Q-2.28 -13.78 -3.16 -13.56 M-5.88 -14.53Q-6.6 -13.46 -7.48 -12.54 M-10.2 -11.23Q-10.92 -9.56 -11.8 -7.93" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M-1.24 -14.9 C-2.6 -13.62 -3.48 -13.56 -3.96 -14.29 Q-4.76 -14.93 -5.48 -13.74 Q-6.36 -12.68 -7.24 -13.62 Q-8.36 -11.87 -9.24 -13 L-9 -11.02 Q-7.64 -11.87 -7.24 -12.62 Q-6.12 -11.75 -5.48 -12.93 Q-4.44 -13.96 -3.96 -13.46 Q-2.76 -12.58 -1.24 -14.9Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M-1.24 -15.07 C-1.56 -16.79 -2.2 -18.18 -3.08 -18.15 Q-4.2 -19.32 -5.16 -18.29 Q-6.36 -18.18 -7.08 -16.9 C-8.12 -16.57 -9.08 -14.27 -9.24 -13.1 C-8.84 -11.88 -8.04 -12.42 -7.24 -14.05 Q-6.36 -12.76 -5.4 -14.08 Q-4.68 -15.26 -3.8 -14.56 C-2.84 -13.35 -1.64 -13.8 -1.24 -15.07Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M-2.76 -17.52Q-3.96 -18.64 -4.92 -17.96 M-6.12 -17.44Q-7 -16.84 -7.8 -15.89" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.46" stroke-linecap="round" opacity=".66"/>
        </g>
        <g class="xc-fir-bough">
        <path d="M-2 -20 C2.37 -22.96 9.78 -19.28 17 -8 Q15.29 -10.27 13.58 -12.22 L15.1 -7.51 Q12.44 -12.28 10.35 -14.58 L11.68 -10.6 Q8.83 -14.63 6.74 -16.16 L7.69 -13.46 Q4.08 -15.6 2.18 -16.68 L2.94 -14.94 Q-1.24 -14.7 -2 -17.33Z" :fill="paint('pine-bough')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M1.04 -19.69Q2.56 -18.52 3.89 -16.72 M3.61 -19.23Q5.13 -18.3 6.46 -16.39 M6.17 -17.88Q7.69 -17.11 9.02 -15.05 M8.74 -17.78Q10.26 -14.91 11.59 -11.59 M11.3 -14.43Q12.82 -11.75 14.15 -8.37 M13.87 -10.17Q15.39 -7.79 16.72 -4.45" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M1.04 -20.21Q1.9 -19.65 2.94 -19.35 M6.17 -19.91Q7.03 -18.73 8.07 -17.66 M11.3 -15.7Q12.16 -13.87 13.2 -12.03" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M1.61 -21.04 C2.84 -19.68 3.63 -19.49 4.06 -20.08 Q4.79 -20.56 5.44 -19.45 Q6.23 -18.48 7.03 -19.33 Q8.04 -17.85 8.83 -18.92 L8.61 -17.17 Q7.39 -17.8 7.03 -18.44 Q6.01 -17.66 5.44 -18.73 Q4.5 -19.72 4.06 -19.33 Q2.98 -18.73 1.61 -21.04Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M1.61 -21.21 C1.9 -22.69 2.48 -23.95 3.27 -23.63 Q4.28 -24.51 5.15 -23.52 Q6.23 -23.76 6.88 -22.24 C7.82 -22.01 8.69 -20.06 8.83 -19.02 C8.47 -17.91 7.75 -18.31 7.03 -19.71 Q6.23 -18.36 5.36 -19.76 Q4.71 -20.86 3.92 -20.33 C3.05 -19.4 1.97 -20.02 1.61 -21.21Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M2.98 -23.12Q4.06 -23.94 4.93 -23.23 M6.01 -22.72Q6.81 -22.18 7.53 -21.38" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.41" stroke-linecap="round" opacity=".66"/>
        </g>
        <g class="xc-fir-bough">
        <path d="M3 -32 C-0.22 -34.71 -5.68 -31.33 -11 -21 Q-9.74 -23.08 -8.48 -24.87 L-9.6 -20.56 Q-7.64 -24.92 -6.1 -27.03 L-7.08 -23.39 Q-4.98 -27.08 -3.44 -28.48 L-4.14 -26.01 Q-1.48 -27.97 -0.08 -28.96 L-0.64 -27.38 Q2.44 -27.16 3 -29.56Z" :fill="paint('pine')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M0.76 -31.72Q-0.36 -30.64 -1.34 -29 M-1.13 -31.3Q-2.25 -30.44 -3.23 -28.69 M-3.02 -30.05Q-4.14 -29.35 -5.12 -27.46 M-4.91 -29.96Q-6.03 -27.33 -7.01 -24.29 M-6.8 -26.89Q-7.92 -24.44 -8.9 -21.35 M-8.69 -22.99Q-9.81 -20.82 -10.79 -17.76" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M0.76 -32.19Q0.13 -31.68 -0.64 -31.41 M-3.02 -31.91Q-3.65 -30.83 -4.42 -29.85 M-6.8 -28.06Q-7.43 -26.38 -8.2 -24.69" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M0.9 -32.75 C-0.53 -31.46 -1.45 -31.23 -1.96 -31.78 Q-2.8 -32.1 -3.55 -30.69 Q-4.48 -29.26 -5.4 -29.61 Q-6.58 -27.21 -7.5 -27.56 L-7.25 -25.94 Q-5.82 -27.73 -5.4 -28.69 Q-4.22 -28.54 -3.55 -29.94 Q-2.46 -31.32 -1.96 -31.01 Q-0.7 -30.47 0.9 -32.75Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M0.9 -32.92 C0.56 -34.51 -0.11 -35.59 -1.03 -35.57 Q-2.21 -36.36 -3.22 -35.05 Q-4.48 -33.96 -5.23 -32.75 C-6.32 -31.74 -7.33 -28.89 -7.5 -27.66 C-7.08 -26.86 -6.24 -27.96 -5.4 -30.01 Q-4.48 -29.54 -3.47 -31.05 Q-2.71 -32.44 -1.79 -32.07 C-0.78 -31.17 0.48 -31.73 0.9 -32.92Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M-0.7 -35.05Q-1.96 -35.81 -2.96 -34.84 M-4.22 -33.81Q-5.15 -32.74 -5.99 -31.34" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.43" stroke-linecap="round" opacity=".66"/>
        </g>
        <g class="xc-fir-bough">
        <path d="M-1 -40 C1.76 -42.44 6.44 -39.69 11 -31 Q9.92 -32.72 8.84 -34.18 L9.8 -30.47 Q8.12 -34.16 6.8 -35.91 L7.64 -32.76 Q5.84 -35.88 4.52 -37.04 L5.12 -34.88 Q2.84 -36.51 1.64 -37.34 L2.12 -35.95 Q-0.52 -35.71 -1 -37.84Z" :fill="paint('pine-bough')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M0.92 -39.77Q1.88 -38.84 2.72 -37.41 M2.54 -39.44Q3.5 -38.72 4.34 -37.22 M4.16 -38.41Q5.12 -37.85 5.96 -36.23 M5.78 -38.44Q6.74 -36.18 7.58 -33.55 M7.4 -35.84Q8.36 -33.76 9.2 -31.1 M9.02 -32.54Q9.98 -30.72 10.82 -28.1" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M0.92 -40.19Q1.46 -39.75 2.12 -39.52 M4.16 -40.06Q4.7 -39.14 5.36 -38.31 M7.4 -36.87Q7.94 -35.44 8.6 -34" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M0.2 -40.37 C1.26 -39.51 1.95 -39.49 2.32 -40.06 Q2.95 -40.55 3.51 -39.61 Q4.19 -38.75 4.88 -39.42 Q5.75 -37.95 6.44 -38.64 L6.25 -37.21 Q5.19 -38.03 4.88 -38.64 Q4.01 -38.04 3.51 -38.98 Q2.7 -39.8 2.32 -39.41 Q1.39 -38.71 0.2 -40.37Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M0.2 -40.54 C0.45 -41.94 0.95 -43.04 1.64 -43.05 Q2.51 -43.97 3.26 -43.16 Q4.19 -43.03 4.76 -41.98 C5.57 -41.63 6.32 -39.72 6.44 -38.74 C6.13 -37.89 5.5 -38.41 4.88 -39.76 Q4.19 -38.81 3.44 -39.88 Q2.88 -40.81 2.2 -40.27 C1.45 -39.31 0.51 -39.61 0.2 -40.54Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M1.39 -42.55Q2.32 -43.44 3.07 -42.91 M4.01 -42.47Q4.69 -41.94 5.32 -41.14" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.36" stroke-linecap="round" opacity=".66"/>
        </g>
        <g class="xc-fir-bough">
        <path d="M0 -51 C-1.38 -52.86 -3.72 -50.72 -6 -44 Q-5.46 -45.33 -4.92 -46.47 L-5.4 -43.61 Q-4.56 -46.46 -3.9 -47.82 L-4.32 -45.4 Q-3.42 -47.81 -2.76 -48.71 L-3.06 -47.05 Q-1.92 -48.31 -1.32 -48.96 L-1.56 -47.89 Q-0.24 -47.71 0 -49.34Z" :fill="paint('pine-bough')" stroke="var(--xc-fir-shadow)" stroke-width=".35" stroke-linejoin="round"/>
        <path d="M-0.96 -50.82Q-1.44 -50.1 -1.86 -49.01 M-1.77 -50.56Q-2.25 -50.01 -2.67 -48.85 M-2.58 -49.77Q-3.06 -49.32 -3.48 -48.08 M-3.39 -49.77Q-3.87 -48.03 -4.29 -46.01 M-4.2 -47.76Q-4.68 -46.15 -5.1 -44.1 M-5.01 -45.21Q-5.49 -43.8 -5.91 -41.78" fill="none" stroke="var(--xc-fir-shadow)" stroke-width=".55" stroke-linecap="round" opacity=".62"/>
        <path d="M-0.96 -51.14Q-1.23 -50.8 -1.56 -50.63 M-2.58 -51.03Q-2.85 -50.31 -3.18 -49.67 M-4.2 -48.55Q-4.47 -47.45 -4.8 -46.34" fill="none" stroke="var(--xc-fir-light)" stroke-width=".48" stroke-linecap="round" opacity=".77"/>
        <path d="M-0.9 -51.41 C-1.44 -50.92 -1.79 -50.84 -1.98 -51.16 Q-2.3 -51.38 -2.59 -50.67 Q-2.94 -49.96 -3.29 -50.22 Q-3.73 -49.02 -4.08 -49.12 L-3.98 -48.38 Q-3.44 -49.24 -3.29 -49.72 Q-2.84 -49.55 -2.59 -50.26 Q-2.17 -50.94 -1.98 -50.74 Q-1.5 -50.4 -0.9 -51.41Z" fill="var(--xc-fir-shadow)" opacity=".6"/>
        <path d="M-0.9 -51.58 C-1.03 -52.53 -1.28 -53.3 -1.63 -53.16 Q-2.08 -53.65 -2.46 -53 Q-2.94 -52.93 -3.22 -51.9 C-3.63 -51.44 -4.02 -49.98 -4.08 -49.22 C-3.92 -48.87 -3.6 -49.39 -3.29 -50.44 Q-2.94 -49.9 -2.55 -50.86 Q-2.27 -51.56 -1.92 -51.31 C-1.54 -50.78 -1.06 -51.03 -0.9 -51.58Z" class="xc-snow-deposit" :fill="paint('branch-snow')"/>
        <path d="M-1.5 -52.87Q-1.98 -53.34 -2.36 -52.87 M-2.84 -52.4Q-3.19 -51.89 -3.51 -51.2" fill="none" stroke="var(--xc-snow-hi)" stroke-width="0.23" stroke-linecap="round" opacity=".66"/>
        </g>
        <!-- A small off-centre cap at the tip; the upper shoot remains green. -->
        <path class="xc-snow-deposit" d="M0-66.8Q-1.4-65.6-2.2-62.8Q-3.8-60.3-2.7-59.7Q-1.1-58.9-.1-61Q1.3-59.7 2.1-61.1Q1.2-64.1 0-66.8Z" :fill="paint('branch-snow')"/>
      </g>
      <g :id="id('gift')">
        <path d="M-9-14H9V0H-9Z" fill="currentColor" stroke="var(--xc-wood-dark)" stroke-width=".6"/>
        <path d="M9-14 13-17 13-3 9 0Z" fill="currentColor"/>
        <path d="M9-14 13-17 13-3 9 0Z" fill="var(--xc-occlusion)" opacity=".32"/>
        <path d="M-9-14-5-17 13-17 9-14Z" fill="var(--xc-sky-light)" opacity=".36"/>
        <path d="M-10-16H10V-12H-10Z" fill="currentColor" stroke="var(--xc-wood-dark)" stroke-width=".6"/>
        <path d="M-2-16H2V0H-2ZM-9-8H9V-6H-9Z" fill="var(--xc-gold)"/>
        <path d="M0-16Q-10-24-7-17Q-3-15 0-16Q10-24 7-17Q3-15 0-16" fill="none" stroke="var(--xc-gold)" stroke-width="1.5"/>
        <path d="M-7-12v10" stroke="var(--xc-snow-hi)" opacity=".28"/>
      </g>
      <g :id="id('lamp')">
        <path d="M-2 0V-31H2V0Z" fill="var(--xc-wood-dark)"/>
        <path d="M-6-34H6L4-23H-4Z" :fill="paint('window')" stroke="var(--xc-wood-dark)" stroke-width="1.5"/>
        <path d="M-8-34 0-39 8-34Z" fill="var(--xc-wood-dark)"/>
        <path d="M-8-35Q0-40 8-35" stroke="var(--xc-snow-hi)" stroke-width="2" stroke-linecap="round"/>
        <path d="M0-33v10M-5-29H5" stroke="var(--xc-wood-dark)" stroke-width=".85"/>
        <path d="M-5 0H5" stroke="var(--xc-wood-dark)" stroke-width="2"/>
      </g>
    </defs>

    <g :mask="paint('mask')">
      <!-- Cold mountain air, golden winter sunlight or a clear blue night. -->
      <rect width="480" height="112" :fill="paint('sky')"/>
      <rect width="480" height="82" :fill="paint('sky-light')"/>
      <g class="xc-day">
        <circle cx="374" cy="19" r="10" fill="var(--xc-sun)" opacity=".95"/>
        <ellipse cx="374" cy="19" rx="40" ry="27" :fill="paint('glow')" opacity=".7"/>
        <path d="M40 19Q53 13 67 17T106 16M182 11Q199 6 212 10T240 9M396 35Q418 29 436 33T474 31" fill="none" stroke="var(--xc-cloud)" stroke-width="3.2" stroke-linecap="round" opacity=".65"/>
      </g>
      <g class="xc-night">
        <ellipse cx="374" cy="18" rx="43" ry="32" :fill="paint('glow')" opacity=".32"/>
        <path d="M377 6A13 13 0 1 0 386 26 10.4 10.4 0 0 1 377 6Z" fill="var(--xc-moon)"/>
        <path d="M120 7h1m27 17h1m37-16h1m57 7h1m55-8h1m38 22h1m69-20h1m29 14h1m24-11h1" stroke="var(--xc-moon)" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M286 12v6m-3-3h6M438 6v4m-2-2h4" stroke="var(--xc-moon)" stroke-width=".8" stroke-linecap="round" opacity=".8"/>
      </g>
      <path d="M0 64 43 33 68 45 116 8 151 32 175 22 226 57 269 36 294 46 326 18 365 47 397 30 443 51 480 26V112H0Z" fill="var(--xc-mountain)"/>
      <path d="M43 33 68 45 53 40 43 38 31 43ZM116 8 151 32 133 27 122 21 114 26 104 22 94 33 81 37ZM175 22 203 41 181 31 173 33 164 29 154 35ZM326 18 365 47 347 38 332 30 320 34 313 30 300 42ZM397 30 421 41 400 36 389 38 383 37ZM480 26V43L467 38 453 44Z" fill="var(--xc-mountain-snow)"/>
      <path d="M116 8 104 22 89 53 112 60 125 36ZM175 22 154 35 144 60 177 58 186 44ZM326 18 313 30 288 58 321 62 337 48ZM397 30 383 37 364 61 400 64 408 46Z" fill="var(--xc-occlusion)" opacity=".21"/>
      <path d="M118 9 151 32 145 37 134 28 122 21 129 42 139 49M327 19 365 47 350 43 332 30 344 54M398 31 442 51 423 47 402 38 409 57" stroke="var(--xc-snow-hi)" stroke-width="1.15" fill="none" opacity=".6"/>
      <path d="M0 70Q47 49 98 60T186 56T283 61T374 52T480 60V112H0Z" fill="var(--xc-fog)"/>
      <g class="xc-forest" color="var(--xc-far-fir)" opacity=".88">
        <use v-for="(t,i) in farTrees" :key="i" :href="href('distant-fir')" :transform="t"/>
      </g>
      <path d="M0 81Q60 69 107 78T205 69T320 77T420 70T480 77V112H0Z" fill="var(--xc-snow-shadow)"/>
      <g color="var(--xc-mid-fir)">
        <use v-for="(t,i) in midTrees" :key="i" :href="href('distant-fir')" :transform="t"/>
      </g>

      <!-- Two tiny distant cottages establish the village rather than isolated icons. -->
      <g class="xc-village" opacity=".8">
        <g transform="translate(168 73) scale(.47)">
          <path d="M-32-29H32V0H-32Z" :fill="paint('timber')"/>
          <path d="M-39-27 0-56 39-27 29-23 0-45-29-23Z" fill="var(--xc-snow)"/>
          <path d="M-20-18H-6V-4H-20ZM10-18H24V-4H10Z" :fill="paint('window')"/>
          <path d="M-13-18v14m-7-7h14m24-7v14m-7-7h14" stroke="var(--xc-wood-dark)" stroke-width="2"/>
        </g>
        <g transform="translate(318 76) scale(.51)">
          <path d="M-30-28H30V0H-30Z" :fill="paint('timber')"/>
          <path d="M-39-27-5-57 38-27 26-24-5-45-27-23Z" fill="var(--xc-snow)"/>
          <path d="M-19-19H-4V-5H-19ZM8-19H23V-5H8Z" :fill="paint('window')"/>
          <path d="M-12-19v14m-7-7h14m24-7v14m-7-7h14" stroke="var(--xc-wood-dark)" stroke-width="2"/>
        </g>
      </g>

      <!-- Snowbanks and a winding track through the forest. -->
      <path d="M0 91Q53 80 105 89T215 82T315 88T410 82T480 85V112H0Z" :fill="paint('snowbank')"/>
      <path d="M239 85Q225 94 257 99T298 112H211Q218 105 214 101T230 85Z" fill="var(--xc-track)" opacity=".74"/>
      <path d="M235 85Q228 94 253 100T283 112M217 99Q230 104 228 112" stroke="var(--xc-snow-hi)" stroke-width="1.1" fill="none" opacity=".58"/>
      <path d="M0 103Q41 95 84 102T161 100M322 104Q359 98 394 103T480 101" stroke="var(--xc-snow-hi)" stroke-width="1.7" fill="none" opacity=".72"/>
      <g class="xc-cast-shadows" :fill="paint('cast')">
        <path d="M128 92 151 97 73 111 24 111 89 99ZM93 96 104 100 27 112H0L59 103ZM189 83 287 84 249 101 118 110 134 103 184 93ZM349 97 378 101 308 112H265ZM417 102 429 106 386 112H369ZM468 98 480 104 429 112H393Z"/>
      </g>
      <g class="xc-contact-shadows" :fill="paint('contact')">
        <ellipse cx="127" cy="98" rx="38" ry="8"/>
        <ellipse cx="93" cy="100" rx="29" ry="6"/>
        <ellipse cx="238" cy="88" rx="82" ry="10"/>
        <ellipse cx="355" cy="103" rx="50" ry="8"/>
        <ellipse cx="418" cy="105" rx="19" ry="5"/>
        <ellipse cx="465" cy="106" rx="35" ry="6"/>
      </g>
      <g class="xc-night xc-light-pools" :fill="paint('ground-light')">
        <path d="M197 70 217 70 235 103Q194 108 160 102Z" opacity=".58"/>
        <path d="M252 71 279 70 305 104Q271 110 238 103Z" opacity=".66"/>
        <ellipse cx="294" cy="95" rx="24" ry="8" opacity=".8"/>
        <ellipse cx="356" cy="103" rx="47" ry="11" opacity=".46"/>
      </g>
      <path d="M221 95l3 1m-2 3 3 1m-1 3 4 1m-1 3 5 1M246 94l2 1m4 3 3 1m3 3 4 1m5 4 5 1" stroke="var(--xc-ground-shadow)" stroke-width="1.25" stroke-linecap="round" opacity=".48"/>

      <!-- Foreground cabin: snow-covered shingle roof, wooden siding,
           chimney, window mullions and a warm porch. -->
      <g class="xc-cabin" transform="translate(236 85)">
        <ellipse cx="0" cy="3" rx="73" ry="7" :fill="paint('contact')"/>
        <!-- Right wall recedes into the scene; gable and eaves have real depth. -->
        <path d="M51-43 67-49 67-8 51 0Z" :fill="paint('timber')" stroke="var(--xc-wood-dark)" stroke-width=".9"/>
        <path d="M51-37 67-43M51-30 67-36M51-23 67-29M51-16 67-22M51-9 67-15" stroke="var(--xc-cabin-shadow)" stroke-width="1.15" opacity=".85"/>
        <path d="M52-39 66-44M52-32 66-37M52-25 66-30M52-18 66-23M52-11 66-16" stroke="var(--xc-cabin-light)" stroke-width="1.3" opacity=".64"/>
        <path d="M51-42 67-48 67-8 51 0Z" fill="var(--xc-cabin-shadow)" opacity=".2"/>
        <path d="M-52-43H51V0H-52Z" :fill="paint('timber')" stroke="var(--xc-cabin-shadow)" stroke-width="1"/>
        <path d="M-52-43-6-71 51-43Z" :fill="paint('timber')" stroke="var(--xc-cabin-shadow)" stroke-width=".8"/>
        <path class="xc-cedar-wall" d="M-52-43H51V0H-52ZM-52-43-6-71 51-43Z" :fill="paint('cedar-logs')" opacity=".78"/>
        <path d="M-52-43H51V0H-52ZM-52-43-6-71 51-43Z" :fill="paint('wall-depth')"/>
        <path d="M-52-40H51V-29H-52Z" :fill="paint('eaves-shadow')"/>
        <g class="xc-cabin-log-ends" :fill="paint('log-end')" stroke="var(--xc-cabin-grain)" stroke-width=".55">
          <ellipse v-for="(y,i) in [-36,-29,-22,-15,-8,-2]" :key="'right-'+i" :cx="i%2 ? 52 : 54" :cy="y" rx="3.7" ry="2.9"/>
          <ellipse v-for="(y,i) in [-36,-29,-22,-15,-8,-2]" :key="'left-'+i" :cx="i%2 ? -53 : -51" :cy="y" rx="3.3" ry="2.8"/>
        </g>
        <path d="M-51-37v2m-2 5v2m2 5v2m-2 5v2m2 5v2M54-37v2m-2 5v2m2 5v2m-2 5v2m2 5v2" stroke="var(--xc-cabin-grain)" stroke-width=".6" stroke-linecap="round" opacity=".85"/>
        <path d="M23-73H38V-40H23Z" fill="var(--xc-chimney)" stroke="var(--xc-wood-dark)" stroke-width=".9"/>
        <path d="M24-65h13m-13 7h13m-6-14v7m3 7v7" stroke="var(--xc-wood-dark)" stroke-width=".65" opacity=".65"/>
        <path d="M20-74Q29-78 41-75L40-71H20Z" fill="var(--xc-snow-hi)"/>
        <path d="M-6-76 10-80 78-46 60-40Z" fill="var(--xc-roof)" stroke="var(--xc-wood-dark)" stroke-width="1"/>
        <path d="M-6-77 10-81 78-47 72-43 59-44Z" :fill="paint('ice')"/>
        <path d="M-62-40-6-76 60-40 50-34-6-63-54-34Z" fill="var(--xc-roof)" stroke="var(--xc-wood-dark)" stroke-width="1.25" stroke-linejoin="round"/>
        <path d="M-60-39-6-73 58-39 50-35-6-66-54-35Z" fill="var(--xc-wood-dark)" opacity=".35"/>
        <path d="M-64-43Q-38-56-9-77Q-6-80-2-77L60-43Q64-38 57-37Q53-36 49-39Q45-35 38-42L-6-67-44-44Q-48-38-53-40Q-60-35-64-43Z" :fill="paint('ice')" stroke="var(--xc-snow-hi)" stroke-width=".9"/>
        <path d="M-55-45-6-75 54-44M-44-42l35-23m13 0 35 21" stroke="var(--xc-snow-hi)" fill="none" stroke-width="1.1" opacity=".7"/>
        <path d="M-47-45-8-69 41-44 49-39Q44-37 38-42L-6-66-43-44Z" fill="var(--xc-snow-shadow)" opacity=".36"/>
        <path d="M-58-37-6-69 54-37 50-34-6-64-54-34Z" :fill="paint('timber')" stroke="var(--xc-cabin-shadow)" stroke-width=".65" stroke-linejoin="round"/>
        <path d="M-57-37-6-68 53-37" stroke="var(--xc-cabin-rim)" stroke-width="1.15" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M-46-32q8-1 15 0m10-2 6 1m28-1 4 1M-47-18q6-1 10 0m16 3 6-1m23-18 5 1m27 13 9 1M-48-6q9-2 18 0m41-2 5 1m7 1 9-1" stroke="var(--xc-cabin-rim)" stroke-width=".55" fill="none" opacity=".55"/>
        <path d="M-52-35Q-48-31-45-35L-45-28-48-32M44-36l3 9 3-8" fill="var(--xc-snow)" opacity=".9"/>
        <g class="xc-night">
          <ellipse cx="-31" cy="-21" rx="27" ry="24" :fill="paint('glow')" opacity=".43"/>
          <ellipse cx="29" cy="-21" rx="26" ry="24" :fill="paint('glow')" opacity=".43"/>
        </g>
        <g class="xc-windows">
          <rect x="-43" y="-32" width="24" height="21" rx="1" :fill="paint('window')" stroke="var(--xc-wood-dark)" stroke-width="2.6"/>
          <rect x="18" y="-32" width="24" height="21" rx="1" :fill="paint('window')" stroke="var(--xc-wood-dark)" stroke-width="2.6"/>
          <path d="M-31-32v21m-12-11h24m49-10v21m-12-11h24" stroke="var(--xc-wood-dark)" stroke-width="1.3"/>
          <path d="M-40-30l6 6m55-6 6 6" stroke="var(--xc-snow-hi)" stroke-width="1" opacity=".55"/>
          <path d="M-45-11h28m33 0h28" stroke="var(--xc-snow-hi)" stroke-width="2.7" stroke-linecap="round"/>
          <circle cx="-6" cy="-53" r="6.2" :fill="paint('window')" stroke="var(--xc-wood-dark)" stroke-width="2"/>
          <path d="M-6-59v12m-6-6H0" stroke="var(--xc-wood-dark)" stroke-width="1.1"/>
        </g>
        <path d="M-12 0V-28H12V0Z" fill="var(--xc-cabin-shadow)" stroke="var(--xc-cabin-rim)" stroke-width="1.25"/>
        <path d="M-9 0V-25H9V0Z" :fill="paint('timber')"/>
        <path d="M-6-22V-2M0-22V-2M6-22V-2" stroke="var(--xc-cabin-grain)" stroke-width=".75"/>
        <circle cx="6" cy="-10" r="1.2" fill="var(--xc-gold)"/>
        <circle cx="0" cy="-19" r="5.5" fill="none" stroke="var(--xc-fir)" stroke-width="3.2"/>
        <path d="M-4-14 0-16 4-14 0-12Z" fill="var(--xc-red-light)"/>
        <path d="M-14 0h28l4 3h-36ZM-18 3h36l3 3h-42Z" fill="var(--xc-snow-shadow)"/>
        <path d="M-58-38Q-45-30-32-37T-7-37T18-37T43-37L53-39" stroke="var(--xc-fir-shadow)" stroke-width="1.2" fill="none"/>
        <g fill="var(--xc-gold)">
          <circle v-for="(pt,i) in cabinLights" :key="i" :cx="pt[0]" :cy="pt[1]" r="1.3"/>
        </g>
      </g>

      <!-- Deep, layered conifers frame the village. -->
      <g class="xc-near-forest">
        <use :href="href('snow-fir')" transform="translate(93 98) scale(.94)"/>
        <use :href="href('snow-fir')" transform="translate(128 95) scale(1.08)"/>
        <use :href="href('snow-fir')" transform="translate(47 95) scale(.72)"/>
        <use :href="href('snow-fir')" transform="translate(469 102) scale(1.15)"/>
        <use :href="href('snow-fir')" transform="translate(429 88) scale(.71)"/>
      </g>

      <!-- Decorated Christmas tree and presents, kept readable at toolbar scale. -->
      <g class="xc-tree" transform="translate(356 100)">
        <ellipse cy="3" rx="43" ry="5" fill="var(--xc-ground-shadow)" opacity=".52"/>
        <use :href="href('snow-fir')" transform="scale(1.12)"/>
        <path d="M-7-61Q0-54 9-58M-15-45Q3-34 17-41M-24-28Q1-15 27-24M-33-12Q0 1 34-9" stroke="var(--xc-gold)" stroke-width="1.5" fill="none" stroke-linecap="round"/>
        <g class="xc-night" opacity=".7">
          <ellipse cx="-11" cy="-44" rx="8" ry="8" :fill="paint('glow')"/>
          <ellipse cx="20" cy="-24" rx="10" ry="9" :fill="paint('glow')"/>
          <ellipse cx="-21" cy="-13" rx="10" ry="9" :fill="paint('glow')"/>
          <ellipse cy="-80" rx="14" ry="14" :fill="paint('glow')"/>
        </g>
        <g fill="var(--xc-gold)">
          <circle v-for="(pt,i) in treeLights" :key="i" :cx="pt[0]" :cy="pt[1]" r="1.55"/>
        </g>
        <g v-for="(o,i) in ornaments" :key="i" :transform="'translate('+o.x+' '+o.y+')'">
          <path d="M0-4v2" stroke="var(--xc-gold)" stroke-width=".7"/>
          <circle r="2.8" :fill="paint(o.fill.includes('gold')?'bauble-gold':'bauble-red')"/>
          <circle cx="-.8" cy="-1" r=".8" fill="var(--xc-snow-hi)" opacity=".85"/>
        </g>
        <path d="M0-88 2.6-81.3 9.7-81-5-69.5 0-75.4 5-69.5 2.7-77.3 9.7-81 2.6-81.3Z" fill="var(--xc-gold)" opacity=".4"/>
        <path d="M0-88 2.5-81.5 9.2-81.1 4-76.8 5.8-70.2 0-73.8-5.8-70.2-4-76.8-9.2-81.1-2.5-81.5Z" fill="var(--xc-gold)" stroke="var(--xc-window)" stroke-width=".65"/>
        <path d="M0-88V-79L-9.2-81.1-2.5-81.5Z" fill="var(--xc-snow-hi)" opacity=".62"/>
        <use :href="href('gift')" color="var(--xc-red-light)" transform="translate(-24 6) scale(.88)"/>
        <use :href="href('gift')" color="var(--xc-fir-light)" transform="translate(-9 8) scale(.64)"/>
        <use :href="href('gift')" color="var(--xc-red)" transform="translate(25 6) scale(.98)"/>
      </g>

      <!-- A snowman and a lamp sit on the same snowy ground. -->
      <g class="xc-snowman" transform="translate(417 104)">
        <ellipse rx="16" ry="3.4" cy="2" fill="var(--xc-ground-shadow)" opacity=".5"/>
        <path d="M-9-24-19-35m9 10-11-1m29 1 13-12m-12 11 11-1" fill="none" stroke="var(--xc-wood)" stroke-width="1.4" stroke-linecap="round"/>
        <circle cy="-10" r="12" :fill="paint('snow-round')"/>
        <ellipse cy="-19" rx="7" ry="3" :fill="paint('contact')" opacity=".62"/>
        <circle cy="-27" r="9" :fill="paint('snow-round')"/>
        <ellipse cy="-33" rx="6" ry="2.7" :fill="paint('contact')" opacity=".54"/>
        <circle cy="-40" r="7.5" :fill="paint('snow-round')"/>
        <path d="M-8-46h16v-3H5v-8H-5v8H-8Z" fill="var(--xc-wood-dark)"/>
        <path d="M-5-51H5" stroke="var(--xc-red-light)" stroke-width="1.8"/>
        <circle cx="-2.8" cy="-42" r="1.1" fill="var(--xc-wood-dark)"/><circle cx="2.8" cy="-42" r="1.1" fill="var(--xc-wood-dark)"/>
        <path d="M0-40 9-38 0-37Z" fill="var(--xc-carrot)"/>
        <path d="M-3-36Q0-34 3-36" stroke="var(--xc-wood-dark)" stroke-width=".8" fill="none"/>
        <path d="M-8-34Q0-30 8-34L8-29Q0-26-8-30ZM5-30 10-19 5-17 1-29Z" :fill="paint('red')"/>
        <g fill="var(--xc-wood-dark)"><circle cy="-24" r="1.25"/><circle cy="-16" r="1.25"/><circle cy="-8" r="1.25"/></g>
      </g>
      <g transform="translate(294 95)">
        <ellipse class="xc-night" cy="-29" rx="22" ry="24" :fill="paint('glow')" opacity=".65"/>
        <use :href="href('lamp')"/>
      </g>
      <g fill="var(--xc-snow-hi)" opacity=".78">
        <circle v-for="(pt,i) in snowSpecks" :key="i" :cx="pt[0]" :cy="pt[1]" :r="pt[2]"/>
      </g>
    </g>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue'
const uid = 'hud-christmas-' + useId()
const id = (part: string) => uid + '-' + part
const href = (part: string) => '#' + id(part)
const paint = (part: string) => 'url(' + href(part) + ')'
// Fixed geometry. Nothing is regenerated during scrolling or painting.
const farTrees = ['translate(10 80) scale(.74)','translate(27 77) scale(.93)','translate(51 79) scale(.65)','translate(75 76) scale(1.02)','translate(99 80) scale(.72)','translate(119 76) scale(.9)','translate(146 77) scale(.79)','translate(181 77) scale(.75)','translate(203 76) scale(.95)','translate(226 80) scale(.72)','translate(267 75) scale(.89)','translate(291 75) scale(.81)','translate(321 78) scale(.75)','translate(343 75) scale(.98)','translate(365 78) scale(.76)','translate(392 74) scale(.92)','translate(414 75) scale(.8)','translate(443 77) scale(.99)','translate(466 76) scale(.87)']
const midTrees = ['translate(12 87) scale(.97)','translate(60 88) scale(.84)','translate(105 90) scale(.92)','translate(154 83) scale(.76)','translate(188 87) scale(.96)','translate(306 87) scale(.95)','translate(334 85) scale(.9)','translate(400 89) scale(1.03)','translate(451 88) scale(.94)']
const cabinLights = [[-51,-36],[-42,-34],[-32,-36],[-21,-34],[-10,-36],[1,-34],[12,-36],[23,-34],[34,-36],[45,-35]]
const treeLights = [[-5,-60],[2,-57],[8,-59],[-13,-45],[-5,-41],[4,-39],[13,-42],[-23,-28],[-15,-24],[-4,-21],[9,-21],[19,-24],[27,-25],[-31,-12],[-21,-9],[-9,-6],[3,-5],[16,-6],[29,-9]]
const ornaments = [{x:-6,y:-50,fill:'var(--xc-red-light)'},{x:8,y:-48,fill:'var(--xc-gold)'},{x:-16,y:-33,fill:'var(--xc-red)'},{x:2,y:-32,fill:'var(--xc-red-light)'},{x:16,y:-32,fill:'var(--xc-gold)'},{x:-24,y:-16,fill:'var(--xc-gold)'},{x:-10,y:-15,fill:'var(--xc-red-light)'},{x:10,y:-13,fill:'var(--xc-red)'},{x:27,y:-15,fill:'var(--xc-gold)'}]
const snowSpecks = [[30,20,.9],[69,38,.9],[107,15,.65],[146,29,1],[170,7,.65],[198,26,.8],[220,4,.8],[258,20,.7],[284,36,1],[308,9,.7],[329,25,.8],[352,6,.7],[392,44,1],[410,13,.75],[441,25,.8],[473,7,.9],[153,68,.8],[304,61,.65],[389,73,.8],[459,59,.8]]
</script>
