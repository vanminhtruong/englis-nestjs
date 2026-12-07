<template>
  <div data-christmas-snow-bar="shell" class="filter-container hud-toolbar">
    <div class="filter-frame">
      <div class="filter-panel__bg" aria-hidden="true">
        <div class="hud-bevel"></div>
        <div class="filter-panel"><HudSeasonalArtwork /></div>
        <div class="hud-inlay"></div>
        <div class="hud-shoulder hud-shoulder--left"></div>
        <div class="hud-shoulder hud-shoulder--right"></div>
        <div class="hud-rail hud-rail--top"></div>
        <div class="hud-rail hud-rail--bottom"></div>
      </div>
      <div class="hud-emblem" aria-hidden="true">
        <svg viewBox="0 0 48 48" fill="none">
          <path d="M24 2 43 13v22L24 46 5 35V13Z" stroke="currentColor" opacity=".23"/>
          <path d="M24 7v34M9 15.5l30 17M9 32.5l30-17M19 11l5 6 5-6M19 37l5-6 5 6M12 22l8-1-2-8M36 26l-8 1 2 8M12 26l8 1-2 8M36 22l-8-1 2-8" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="m24 19 5 5-5 5-5-5Z" fill="currentColor" opacity=".75"/>
        </svg>
        <svg class="hud-halloween-emblem" viewBox="0 0 48 48" aria-hidden="true">
          <path d="M22 14Q21 7 30 5L31 8Q25 9 26 15Z" fill="var(--hh-stem)" stroke="var(--hh-wood)" stroke-width=".8"/>
          <path d="M24 15Q11 7 6 21T12 39Q20 44 24 40Q33 45 40 36Q47 23 38 16Q31 11 24 15Z" fill="var(--hh-pumpkin)" stroke="var(--hh-pumpkin-shadow)" stroke-width="1.6"/>
          <path d="M18 14Q9 26 17 39M30 14Q39 26 31 39" stroke="var(--hh-pumpkin-shadow)" stroke-width="1.4" fill="none"/>
          <path d="M13 17Q8 23 11 28M24 16Q20 19 20 22M35 17l3 5" stroke="var(--hh-pumpkin-light)" stroke-width="1.4" stroke-linecap="round" fill="none"/>
          <path d="m13 26 5-7 5 7Zm13 0 5-7 5 7Zm-4 4 2-4 3 4ZM12 30l7 3 2-3 5 3 4-3 6-1q-4 10-12 9t-12-8Z" fill="var(--hh-carve)"/>
        </svg>
      </div>
      <div class="hud-crest" aria-hidden="true">
        <span class="hud-crest__wing"></span>
        <svg viewBox="0 0 32 32" fill="none">
          <path d="M16 1 30 16 16 31 2 16Z" stroke="currentColor" opacity=".45"/>
          <path d="M16 3 19.5 12.5 29 16 19.5 19.5 16 29 12.5 19.5 3 16 12.5 12.5Z" fill="currentColor"/>
          <path d="m16 3 0 13 13 0-9.5-3.5ZM16 29V16H3l9.5 3.5Z" fill="var(--hud-star-light)"/>
        </svg>
        <span class="hud-crest__wing"></span>
      </div>

      <svg class="hud-sprig hud-sprig--left" viewBox="0 0 110 42" fill="none" aria-hidden="true">
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 38Q47 29 106 8" stroke="var(--hud-fir-stem)" stroke-width="1.8"/>
          <path d="M12 36Q12.0 26.9 12 12 M20 34Q26.7 24.5 36 9 M30 32Q38.4 25.9 50 15 M40 29Q47.1 19.5 57 4 M49 26Q58.2 20.7 71 11 M59 23Q67.0 16.0 78 4 M66 21Q77.3 18.6 93 13 M18 34Q25.1 37.1 35 39 M35 31Q44.2 33.3 57 34 M52 25Q62.9 27.7 78 29 M70 19Q81.8 21.3 98 22 M85 13Q94.7 11.9 108 8" stroke="var(--hud-fir-stem)" stroke-width=".95"/>
          <path d="M12.0 33.8Q8.8 33.8 7.1 29.7 M12.0 31.6Q13.6 31.6 14.5 26.9 M12.0 27.3Q9.8 27.3 8.6 23.2 M12.0 25.1Q13.3 25.1 14.1 20.4 M12.0 20.7Q10.6 20.7 9.9 16.6 M12.0 18.5Q13.2 18.5 13.8 13.8 M12.0 14.2Q11.3 14.2 10.8 10.1 M21.5 31.7Q23.5 33.0 26.8 30.3 M25.8 24.9Q27.1 25.8 30.1 22.8 M30.2 18.1Q31.1 18.7 33.7 15.5 M34.5 11.3Q35.2 11.7 37.7 8.4 M33.6 28.9Q31.9 26.9 34.6 22.8 M39.1 24.3Q37.5 22.5 40.3 18.4 M44.5 19.6Q43.4 18.2 46.3 14.4 M41.5 26.7Q40.0 25.7 41.5 21.7 M43.1 24.5Q45.7 26.2 49.8 23.3 M46.2 19.9Q44.7 18.9 46.2 15.0 M47.7 17.6Q49.8 19.0 53.5 15.9 M50.8 13.1Q49.4 12.1 51.0 8.3 M52.4 10.8Q53.7 11.7 57.1 8.3 M55.5 6.3Q54.4 5.5 56.1 1.8 M51.0 24.6Q52.5 26.8 56.6 25.6 M57.0 20.5Q58.4 22.6 62.5 21.4 M63.0 16.5Q64.1 18.1 68.2 16.7 M69.0 12.4Q69.8 13.5 73.6 11.8 M62.5 19.5Q60.9 18.0 63.3 13.8 M67.6 14.4Q66.6 13.3 69.4 9.5 M72.8 9.2Q72.2 8.5 75.1 4.9 M68.5 20.3Q67.5 17.1 70.9 14.2 M70.9 19.5Q71.4 21.1 76.1 20.7 M75.8 18.1Q75.1 15.8 78.7 13.4 M78.3 17.4Q78.6 18.6 83.3 17.9 M83.2 15.9Q82.8 14.5 86.5 12.5 M85.6 15.2Q85.9 16.2 90.6 15.4 M90.5 13.7Q90.3 12.9 94.1 11.4 M19.5 34.5Q18.8 37.0 22.3 39.5 M24.2 35.8Q23.7 37.5 27.4 39.5 M28.8 37.2Q28.5 38.2 32.3 39.9 M33.5 38.5Q33.3 39.2 37.1 40.7 M39.0 31.5Q39.3 29.1 44.2 28.5 M45.0 32.4Q45.3 30.1 50.1 29.5 M51.0 33.2Q51.2 31.4 56.0 31.0 M54.4 25.4Q54.6 23.6 58.8 23.3 M56.7 25.7Q56.3 28.8 60.7 31.1 M61.5 26.5Q61.7 24.8 65.9 24.6 M63.8 26.8Q63.4 29.3 67.9 31.4 M68.5 27.5Q68.8 26.0 73.0 25.8 M70.9 27.9Q70.6 29.6 75.1 31.3 M75.6 28.6Q75.8 27.4 80.0 27.4 M72.5 19.3Q72.3 21.6 76.2 23.3 M80.2 20.1Q79.9 22.4 83.9 24.0 M87.8 20.9Q87.6 22.9 91.6 24.4 M95.5 21.7Q95.3 23.1 99.3 24.3 M89.2 12.1Q88.7 9.7 93.0 7.4 M95.5 10.7Q95.1 9.2 99.5 7.4 M101.7 9.4Q101.5 8.4 106.0 6.9" stroke="var(--hud-fir-bright)" stroke-width="1.1"/>
          <path d="M12.0 33.8Q15.2 33.8 16.9 29.7 M12.0 31.6Q10.4 31.6 9.5 26.9 M12.0 27.3Q14.2 27.3 15.4 23.2 M12.0 25.1Q10.7 25.1 9.9 20.4 M12.0 20.7Q13.4 20.7 14.1 16.6 M12.0 18.5Q10.8 18.5 10.2 13.8 M12.0 14.2Q12.7 14.2 13.2 10.1 M21.5 31.7Q19.4 30.4 20.5 26.3 M22.9 29.5Q21.3 28.4 23.0 23.9 M22.9 29.5Q24.5 30.5 27.9 27.1 M25.8 24.9Q24.5 24.1 26.0 20.1 M27.3 22.6Q25.7 21.6 27.4 17.1 M27.3 22.6Q28.8 23.6 32.2 20.2 M30.2 18.1Q29.3 17.5 31.0 13.8 M31.6 15.8Q30.3 14.9 32.1 10.5 M31.6 15.8Q33.0 16.7 36.3 13.2 M34.5 11.3Q33.9 10.9 35.8 7.2 M31.8 30.5Q30.7 29.1 33.2 25.7 M31.8 30.5Q33.0 31.8 36.7 29.9 M33.6 28.9Q35.3 30.9 39.8 29.0 M37.3 25.8Q36.4 24.8 39.0 21.5 M37.3 25.8Q38.2 26.9 41.8 24.8 M39.1 24.3Q40.6 26.1 45.1 24.0 M42.7 21.2Q42.0 20.3 44.7 17.1 M42.7 21.2Q43.5 22.1 47.0 19.9 M44.5 19.6Q45.7 21.0 50.0 18.7 M48.2 16.5Q47.5 15.8 50.3 12.7 M48.2 16.5Q48.8 17.3 52.3 15.1 M41.5 26.7Q43.1 27.8 46.2 24.9 M43.1 24.5Q40.5 22.7 41.7 17.8 M46.2 19.9Q47.7 20.9 50.8 18.1 M47.7 17.6Q45.7 16.2 47.2 11.6 M50.8 13.1Q52.2 14.0 55.3 11.2 M52.4 10.8Q51.0 9.9 52.9 5.5 M55.5 6.3Q56.5 7.0 59.4 4.0 M51.0 24.6Q49.5 22.5 52.2 19.1 M53.0 23.3Q51.3 20.8 54.3 16.8 M53.0 23.3Q54.7 25.7 59.5 24.4 M57.0 20.5Q55.6 18.5 58.3 15.1 M59.0 19.2Q57.9 17.5 61.1 14.0 M59.0 19.2Q60.1 20.8 64.6 19.1 M63.0 16.5Q61.9 14.8 64.6 11.6 M65.0 15.1Q64.3 14.1 67.8 10.9 M65.0 15.1Q65.7 16.1 69.9 14.0 M69.0 12.4Q68.2 11.2 71.2 8.3 M60.7 21.3Q58.4 18.9 60.1 14.8 M60.7 21.3Q63.1 23.6 67.2 21.9 M62.5 19.5Q64.0 21.1 68.2 18.7 M65.9 16.1Q64.0 14.2 65.8 10.2 M65.9 16.1Q67.8 18.0 71.8 16.2 M67.6 14.4Q68.7 15.4 72.5 12.6 M71.1 10.9Q69.7 9.5 71.9 5.9 M71.1 10.9Q72.5 12.3 76.1 10.1 M72.8 9.2Q73.5 9.8 77.1 6.9 M76.3 5.7Q75.5 4.9 77.9 1.6 M76.3 5.7Q77.1 6.5 80.4 4.1 M68.5 20.3Q69.4 23.5 73.8 24.0 M70.9 19.5Q70.4 18.0 74.7 15.8 M75.8 18.1Q76.5 20.4 80.8 20.4 M78.3 17.4Q77.9 16.1 82.2 14.2 M83.2 15.9Q83.6 17.3 87.8 16.9 M85.6 15.2Q85.3 14.2 89.7 12.3 M90.5 13.7Q90.8 14.5 94.8 13.8 M19.5 34.5Q20.3 31.9 24.6 31.7 M21.1 34.9Q21.6 33.2 26.4 33.7 M21.1 34.9Q20.6 36.6 24.8 38.8 M24.2 35.8Q24.7 34.2 28.9 34.4 M25.7 36.3Q26.2 34.7 31.0 35.1 M25.7 36.3Q25.3 37.9 29.5 40.1 M28.8 37.2Q29.1 36.1 33.2 36.7 M30.4 37.6Q30.8 36.2 35.5 36.7 M30.4 37.6Q29.9 39.1 34.2 41.2 M33.5 38.5Q33.7 37.9 37.7 38.7 M37.0 31.3Q37.3 29.4 41.5 28.9 M37.0 31.3Q36.7 33.2 40.7 34.7 M39.0 31.5Q38.7 33.9 43.2 35.9 M43.0 32.1Q43.2 30.7 47.3 30.6 M43.0 32.1Q42.8 33.5 46.8 34.7 M45.0 32.4Q44.7 34.6 49.2 36.5 M49.0 32.9Q49.1 31.8 53.3 31.8 M49.0 32.9Q48.9 34.0 52.8 35.1 M51.0 33.2Q50.8 35.0 55.3 36.6 M55.0 33.7Q55.1 32.8 59.2 32.9 M55.0 33.7Q54.9 34.6 58.9 35.7 M54.4 25.4Q54.1 27.1 58.0 28.6 M56.7 25.7Q57.2 22.7 62.1 21.8 M61.5 26.5Q61.2 28.1 65.1 29.6 M63.8 26.8Q64.2 24.3 69.1 23.7 M68.5 27.5Q68.3 29.1 72.2 30.5 M70.9 27.9Q71.2 26.2 76.0 26.0 M75.6 28.6Q75.4 29.9 79.4 31.1 M72.5 19.3Q72.8 16.9 77.0 16.1 M75.1 19.5Q75.4 16.5 80.3 15.3 M75.1 19.5Q74.8 22.6 79.3 24.8 M80.2 20.1Q80.4 17.8 84.6 17.0 M82.7 20.4Q83.0 18.2 87.8 17.5 M82.7 20.4Q82.5 22.5 87.0 24.2 M87.8 20.9Q88.0 18.9 92.2 18.3 M90.4 21.2Q90.5 19.9 95.3 19.7 M90.4 21.2Q90.2 22.5 94.8 23.7 M95.5 21.7Q95.6 20.3 99.8 20.0 M87.1 12.5Q86.4 9.5 90.1 7.0 M87.1 12.5Q87.8 15.6 92.1 16.4 M89.2 12.1Q89.7 14.5 94.6 14.8 M93.4 11.2Q92.8 8.5 96.5 6.2 M93.4 11.2Q93.9 13.8 98.3 14.4 M95.5 10.7Q95.8 12.3 100.6 12.1 M99.6 9.8Q99.2 7.8 103.0 5.9 M99.6 9.8Q100.1 11.8 104.3 12.0 M101.7 9.4Q101.9 10.3 106.6 9.8 M105.9 8.5Q105.6 7.3 109.5 5.7 M105.9 8.5Q106.2 9.7 110.3 9.4" stroke="var(--hud-fir)" stroke-width="1.1"/>
          <path d="M12.0 29.5Q9.3 29.5 7.9 26.0 M12.0 29.5Q14.7 29.5 16.1 26.0 M12.0 22.9Q9.7 22.9 8.5 19.4 M12.0 22.9Q14.3 22.9 15.5 19.4 M12.0 16.4Q10.4 16.4 9.5 12.9 M12.0 16.4Q13.6 16.4 14.5 12.9 M24.4 27.2Q26.9 28.8 30.1 26.7 M28.7 20.4Q30.6 21.5 33.4 19.2 M33.1 13.5Q34.2 14.3 36.7 11.7 M35.5 27.4Q33.8 25.4 35.5 22.1 M40.9 22.7Q39.8 21.5 41.9 18.5 M46.4 18.1Q45.7 17.4 48.1 14.7 M44.6 22.2Q43.1 21.1 44.2 17.7 M44.6 22.2Q46.2 23.2 49.0 20.9 M49.3 15.4Q48.3 14.7 49.7 11.4 M49.3 15.4Q50.3 16.0 52.8 13.5 M53.9 8.5Q53.2 8.1 54.8 4.9 M53.9 8.5Q54.6 9.0 56.9 6.4 M55.0 21.9Q55.8 23.1 59.2 21.8 M61.0 17.8Q61.7 18.8 64.9 17.4 M67.0 13.7Q67.6 14.6 70.8 13.1 M64.2 17.8Q62.9 16.6 64.7 13.4 M69.4 12.6Q68.2 11.4 70.0 8.3 M74.5 7.5Q73.5 6.4 75.5 3.4 M73.4 18.8Q72.7 16.5 75.6 14.2 M73.4 18.8Q74.1 21.2 77.8 21.5 M80.7 16.6Q80.1 14.5 83.1 12.4 M80.7 16.6Q81.3 18.7 85.0 18.9 M88.1 14.5Q87.6 12.9 90.7 11.1 M88.1 14.5Q88.5 16.0 92.2 15.8 M22.6 35.4Q21.8 38.2 24.7 40.7 M27.3 36.7Q26.6 38.9 29.7 41.0 M31.9 38.1Q31.5 39.5 34.6 41.2 M41.0 31.8Q41.4 29.1 45.0 28.1 M47.0 32.6Q47.2 30.8 50.8 30.3 M53.0 33.5Q53.1 32.4 56.7 32.3 M59.1 26.1Q59.4 24.0 63.0 23.5 M59.1 26.1Q58.8 28.1 62.1 29.8 M66.2 27.2Q66.4 25.9 69.9 25.7 M66.2 27.2Q66.0 28.5 69.3 29.7 M73.3 28.3Q73.4 27.5 76.9 27.6 M73.3 28.3Q73.1 29.1 76.5 30.0 M77.6 19.8Q77.5 21.3 80.9 22.5 M85.3 20.6Q85.1 21.8 88.6 22.8 M92.9 21.5Q92.8 22.4 96.2 23.3 M91.3 11.6Q90.9 10.1 94.2 8.5 M97.5 10.3Q97.2 8.8 100.5 7.2 M103.8 8.9Q103.5 7.6 106.8 6.2" stroke="var(--hud-fir)" stroke-width=".9"/>
          <path d="M24.4 27.2Q21.9 25.6 22.4 21.8 M28.7 20.4Q26.9 19.2 27.8 15.6 M33.1 13.5Q32.0 12.8 33.3 9.5 M35.5 27.4Q37.1 29.3 40.7 28.1 M40.9 22.7Q42.0 24.0 45.2 22.4 M46.4 18.1Q47.0 18.8 50.0 16.9 M55.0 21.9Q54.2 20.7 56.6 18.0 M61.0 17.8Q60.3 16.8 62.8 14.3 M67.0 13.7Q66.4 12.9 69.0 10.4 M64.2 17.8Q65.4 19.1 68.6 17.3 M69.4 12.6Q70.6 13.8 73.7 12.0 M74.5 7.5Q75.6 8.5 78.6 6.5 M22.6 35.4Q23.5 32.5 27.3 32.0 M27.3 36.7Q27.9 34.6 31.6 34.4 M31.9 38.1Q32.3 36.7 35.9 37.0 M41.0 31.8Q40.6 34.6 43.9 36.5 M47.0 32.6Q46.8 34.4 50.1 35.9 M53.0 33.5Q52.9 34.5 56.3 35.5 M77.6 19.8Q77.8 18.3 81.4 17.8 M85.3 20.6Q85.4 19.5 88.9 19.2 M92.9 21.5Q93.0 20.5 96.5 20.4 M91.3 11.6Q91.6 13.2 95.2 13.3 M97.5 10.3Q97.9 11.8 101.5 11.8 M103.8 8.9Q104.1 10.2 107.7 10.2" stroke="var(--hud-fir-bright)" stroke-width=".9"/>
        </g>
        <g fill="var(--hud-berry)" stroke="var(--hud-berry-line)" stroke-width=".65">
          <circle cx="25" cy="32" r="4.2"/><circle cx="34" cy="29" r="3.9"/><circle cx="39" cy="35" r="3.6"/>
          <circle cx="44" cy="29" r="2.4"/>
        </g>
        <g fill="white" opacity=".65"><circle cx="23.7" cy="30.6" r="1"/><circle cx="32.8" cy="27.8" r=".9"/><circle cx="37.9" cy="33.8" r=".8"/></g>
      </svg>
      <svg class="hud-sprig hud-sprig--right" viewBox="0 0 110 42" fill="none" aria-hidden="true">
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 38Q47 29 106 8" stroke="var(--hud-fir-stem)" stroke-width="1.8"/>
          <path d="M12 36Q12.0 26.9 12 12 M20 34Q26.7 24.5 36 9 M30 32Q38.4 25.9 50 15 M40 29Q47.1 19.5 57 4 M49 26Q58.2 20.7 71 11 M59 23Q67.0 16.0 78 4 M66 21Q77.3 18.6 93 13 M18 34Q25.1 37.1 35 39 M35 31Q44.2 33.3 57 34 M52 25Q62.9 27.7 78 29 M70 19Q81.8 21.3 98 22 M85 13Q94.7 11.9 108 8" stroke="var(--hud-fir-stem)" stroke-width=".95"/>
          <path d="M12.0 33.8Q8.8 33.8 7.1 29.7 M12.0 31.6Q13.6 31.6 14.5 26.9 M12.0 27.3Q9.8 27.3 8.6 23.2 M12.0 25.1Q13.3 25.1 14.1 20.4 M12.0 20.7Q10.6 20.7 9.9 16.6 M12.0 18.5Q13.2 18.5 13.8 13.8 M12.0 14.2Q11.3 14.2 10.8 10.1 M21.5 31.7Q23.5 33.0 26.8 30.3 M25.8 24.9Q27.1 25.8 30.1 22.8 M30.2 18.1Q31.1 18.7 33.7 15.5 M34.5 11.3Q35.2 11.7 37.7 8.4 M33.6 28.9Q31.9 26.9 34.6 22.8 M39.1 24.3Q37.5 22.5 40.3 18.4 M44.5 19.6Q43.4 18.2 46.3 14.4 M41.5 26.7Q40.0 25.7 41.5 21.7 M43.1 24.5Q45.7 26.2 49.8 23.3 M46.2 19.9Q44.7 18.9 46.2 15.0 M47.7 17.6Q49.8 19.0 53.5 15.9 M50.8 13.1Q49.4 12.1 51.0 8.3 M52.4 10.8Q53.7 11.7 57.1 8.3 M55.5 6.3Q54.4 5.5 56.1 1.8 M51.0 24.6Q52.5 26.8 56.6 25.6 M57.0 20.5Q58.4 22.6 62.5 21.4 M63.0 16.5Q64.1 18.1 68.2 16.7 M69.0 12.4Q69.8 13.5 73.6 11.8 M62.5 19.5Q60.9 18.0 63.3 13.8 M67.6 14.4Q66.6 13.3 69.4 9.5 M72.8 9.2Q72.2 8.5 75.1 4.9 M68.5 20.3Q67.5 17.1 70.9 14.2 M70.9 19.5Q71.4 21.1 76.1 20.7 M75.8 18.1Q75.1 15.8 78.7 13.4 M78.3 17.4Q78.6 18.6 83.3 17.9 M83.2 15.9Q82.8 14.5 86.5 12.5 M85.6 15.2Q85.9 16.2 90.6 15.4 M90.5 13.7Q90.3 12.9 94.1 11.4 M19.5 34.5Q18.8 37.0 22.3 39.5 M24.2 35.8Q23.7 37.5 27.4 39.5 M28.8 37.2Q28.5 38.2 32.3 39.9 M33.5 38.5Q33.3 39.2 37.1 40.7 M39.0 31.5Q39.3 29.1 44.2 28.5 M45.0 32.4Q45.3 30.1 50.1 29.5 M51.0 33.2Q51.2 31.4 56.0 31.0 M54.4 25.4Q54.6 23.6 58.8 23.3 M56.7 25.7Q56.3 28.8 60.7 31.1 M61.5 26.5Q61.7 24.8 65.9 24.6 M63.8 26.8Q63.4 29.3 67.9 31.4 M68.5 27.5Q68.8 26.0 73.0 25.8 M70.9 27.9Q70.6 29.6 75.1 31.3 M75.6 28.6Q75.8 27.4 80.0 27.4 M72.5 19.3Q72.3 21.6 76.2 23.3 M80.2 20.1Q79.9 22.4 83.9 24.0 M87.8 20.9Q87.6 22.9 91.6 24.4 M95.5 21.7Q95.3 23.1 99.3 24.3 M89.2 12.1Q88.7 9.7 93.0 7.4 M95.5 10.7Q95.1 9.2 99.5 7.4 M101.7 9.4Q101.5 8.4 106.0 6.9" stroke="var(--hud-fir-bright)" stroke-width="1.1"/>
          <path d="M12.0 33.8Q15.2 33.8 16.9 29.7 M12.0 31.6Q10.4 31.6 9.5 26.9 M12.0 27.3Q14.2 27.3 15.4 23.2 M12.0 25.1Q10.7 25.1 9.9 20.4 M12.0 20.7Q13.4 20.7 14.1 16.6 M12.0 18.5Q10.8 18.5 10.2 13.8 M12.0 14.2Q12.7 14.2 13.2 10.1 M21.5 31.7Q19.4 30.4 20.5 26.3 M22.9 29.5Q21.3 28.4 23.0 23.9 M22.9 29.5Q24.5 30.5 27.9 27.1 M25.8 24.9Q24.5 24.1 26.0 20.1 M27.3 22.6Q25.7 21.6 27.4 17.1 M27.3 22.6Q28.8 23.6 32.2 20.2 M30.2 18.1Q29.3 17.5 31.0 13.8 M31.6 15.8Q30.3 14.9 32.1 10.5 M31.6 15.8Q33.0 16.7 36.3 13.2 M34.5 11.3Q33.9 10.9 35.8 7.2 M31.8 30.5Q30.7 29.1 33.2 25.7 M31.8 30.5Q33.0 31.8 36.7 29.9 M33.6 28.9Q35.3 30.9 39.8 29.0 M37.3 25.8Q36.4 24.8 39.0 21.5 M37.3 25.8Q38.2 26.9 41.8 24.8 M39.1 24.3Q40.6 26.1 45.1 24.0 M42.7 21.2Q42.0 20.3 44.7 17.1 M42.7 21.2Q43.5 22.1 47.0 19.9 M44.5 19.6Q45.7 21.0 50.0 18.7 M48.2 16.5Q47.5 15.8 50.3 12.7 M48.2 16.5Q48.8 17.3 52.3 15.1 M41.5 26.7Q43.1 27.8 46.2 24.9 M43.1 24.5Q40.5 22.7 41.7 17.8 M46.2 19.9Q47.7 20.9 50.8 18.1 M47.7 17.6Q45.7 16.2 47.2 11.6 M50.8 13.1Q52.2 14.0 55.3 11.2 M52.4 10.8Q51.0 9.9 52.9 5.5 M55.5 6.3Q56.5 7.0 59.4 4.0 M51.0 24.6Q49.5 22.5 52.2 19.1 M53.0 23.3Q51.3 20.8 54.3 16.8 M53.0 23.3Q54.7 25.7 59.5 24.4 M57.0 20.5Q55.6 18.5 58.3 15.1 M59.0 19.2Q57.9 17.5 61.1 14.0 M59.0 19.2Q60.1 20.8 64.6 19.1 M63.0 16.5Q61.9 14.8 64.6 11.6 M65.0 15.1Q64.3 14.1 67.8 10.9 M65.0 15.1Q65.7 16.1 69.9 14.0 M69.0 12.4Q68.2 11.2 71.2 8.3 M60.7 21.3Q58.4 18.9 60.1 14.8 M60.7 21.3Q63.1 23.6 67.2 21.9 M62.5 19.5Q64.0 21.1 68.2 18.7 M65.9 16.1Q64.0 14.2 65.8 10.2 M65.9 16.1Q67.8 18.0 71.8 16.2 M67.6 14.4Q68.7 15.4 72.5 12.6 M71.1 10.9Q69.7 9.5 71.9 5.9 M71.1 10.9Q72.5 12.3 76.1 10.1 M72.8 9.2Q73.5 9.8 77.1 6.9 M76.3 5.7Q75.5 4.9 77.9 1.6 M76.3 5.7Q77.1 6.5 80.4 4.1 M68.5 20.3Q69.4 23.5 73.8 24.0 M70.9 19.5Q70.4 18.0 74.7 15.8 M75.8 18.1Q76.5 20.4 80.8 20.4 M78.3 17.4Q77.9 16.1 82.2 14.2 M83.2 15.9Q83.6 17.3 87.8 16.9 M85.6 15.2Q85.3 14.2 89.7 12.3 M90.5 13.7Q90.8 14.5 94.8 13.8 M19.5 34.5Q20.3 31.9 24.6 31.7 M21.1 34.9Q21.6 33.2 26.4 33.7 M21.1 34.9Q20.6 36.6 24.8 38.8 M24.2 35.8Q24.7 34.2 28.9 34.4 M25.7 36.3Q26.2 34.7 31.0 35.1 M25.7 36.3Q25.3 37.9 29.5 40.1 M28.8 37.2Q29.1 36.1 33.2 36.7 M30.4 37.6Q30.8 36.2 35.5 36.7 M30.4 37.6Q29.9 39.1 34.2 41.2 M33.5 38.5Q33.7 37.9 37.7 38.7 M37.0 31.3Q37.3 29.4 41.5 28.9 M37.0 31.3Q36.7 33.2 40.7 34.7 M39.0 31.5Q38.7 33.9 43.2 35.9 M43.0 32.1Q43.2 30.7 47.3 30.6 M43.0 32.1Q42.8 33.5 46.8 34.7 M45.0 32.4Q44.7 34.6 49.2 36.5 M49.0 32.9Q49.1 31.8 53.3 31.8 M49.0 32.9Q48.9 34.0 52.8 35.1 M51.0 33.2Q50.8 35.0 55.3 36.6 M55.0 33.7Q55.1 32.8 59.2 32.9 M55.0 33.7Q54.9 34.6 58.9 35.7 M54.4 25.4Q54.1 27.1 58.0 28.6 M56.7 25.7Q57.2 22.7 62.1 21.8 M61.5 26.5Q61.2 28.1 65.1 29.6 M63.8 26.8Q64.2 24.3 69.1 23.7 M68.5 27.5Q68.3 29.1 72.2 30.5 M70.9 27.9Q71.2 26.2 76.0 26.0 M75.6 28.6Q75.4 29.9 79.4 31.1 M72.5 19.3Q72.8 16.9 77.0 16.1 M75.1 19.5Q75.4 16.5 80.3 15.3 M75.1 19.5Q74.8 22.6 79.3 24.8 M80.2 20.1Q80.4 17.8 84.6 17.0 M82.7 20.4Q83.0 18.2 87.8 17.5 M82.7 20.4Q82.5 22.5 87.0 24.2 M87.8 20.9Q88.0 18.9 92.2 18.3 M90.4 21.2Q90.5 19.9 95.3 19.7 M90.4 21.2Q90.2 22.5 94.8 23.7 M95.5 21.7Q95.6 20.3 99.8 20.0 M87.1 12.5Q86.4 9.5 90.1 7.0 M87.1 12.5Q87.8 15.6 92.1 16.4 M89.2 12.1Q89.7 14.5 94.6 14.8 M93.4 11.2Q92.8 8.5 96.5 6.2 M93.4 11.2Q93.9 13.8 98.3 14.4 M95.5 10.7Q95.8 12.3 100.6 12.1 M99.6 9.8Q99.2 7.8 103.0 5.9 M99.6 9.8Q100.1 11.8 104.3 12.0 M101.7 9.4Q101.9 10.3 106.6 9.8 M105.9 8.5Q105.6 7.3 109.5 5.7 M105.9 8.5Q106.2 9.7 110.3 9.4" stroke="var(--hud-fir)" stroke-width="1.1"/>
          <path d="M12.0 29.5Q9.3 29.5 7.9 26.0 M12.0 29.5Q14.7 29.5 16.1 26.0 M12.0 22.9Q9.7 22.9 8.5 19.4 M12.0 22.9Q14.3 22.9 15.5 19.4 M12.0 16.4Q10.4 16.4 9.5 12.9 M12.0 16.4Q13.6 16.4 14.5 12.9 M24.4 27.2Q26.9 28.8 30.1 26.7 M28.7 20.4Q30.6 21.5 33.4 19.2 M33.1 13.5Q34.2 14.3 36.7 11.7 M35.5 27.4Q33.8 25.4 35.5 22.1 M40.9 22.7Q39.8 21.5 41.9 18.5 M46.4 18.1Q45.7 17.4 48.1 14.7 M44.6 22.2Q43.1 21.1 44.2 17.7 M44.6 22.2Q46.2 23.2 49.0 20.9 M49.3 15.4Q48.3 14.7 49.7 11.4 M49.3 15.4Q50.3 16.0 52.8 13.5 M53.9 8.5Q53.2 8.1 54.8 4.9 M53.9 8.5Q54.6 9.0 56.9 6.4 M55.0 21.9Q55.8 23.1 59.2 21.8 M61.0 17.8Q61.7 18.8 64.9 17.4 M67.0 13.7Q67.6 14.6 70.8 13.1 M64.2 17.8Q62.9 16.6 64.7 13.4 M69.4 12.6Q68.2 11.4 70.0 8.3 M74.5 7.5Q73.5 6.4 75.5 3.4 M73.4 18.8Q72.7 16.5 75.6 14.2 M73.4 18.8Q74.1 21.2 77.8 21.5 M80.7 16.6Q80.1 14.5 83.1 12.4 M80.7 16.6Q81.3 18.7 85.0 18.9 M88.1 14.5Q87.6 12.9 90.7 11.1 M88.1 14.5Q88.5 16.0 92.2 15.8 M22.6 35.4Q21.8 38.2 24.7 40.7 M27.3 36.7Q26.6 38.9 29.7 41.0 M31.9 38.1Q31.5 39.5 34.6 41.2 M41.0 31.8Q41.4 29.1 45.0 28.1 M47.0 32.6Q47.2 30.8 50.8 30.3 M53.0 33.5Q53.1 32.4 56.7 32.3 M59.1 26.1Q59.4 24.0 63.0 23.5 M59.1 26.1Q58.8 28.1 62.1 29.8 M66.2 27.2Q66.4 25.9 69.9 25.7 M66.2 27.2Q66.0 28.5 69.3 29.7 M73.3 28.3Q73.4 27.5 76.9 27.6 M73.3 28.3Q73.1 29.1 76.5 30.0 M77.6 19.8Q77.5 21.3 80.9 22.5 M85.3 20.6Q85.1 21.8 88.6 22.8 M92.9 21.5Q92.8 22.4 96.2 23.3 M91.3 11.6Q90.9 10.1 94.2 8.5 M97.5 10.3Q97.2 8.8 100.5 7.2 M103.8 8.9Q103.5 7.6 106.8 6.2" stroke="var(--hud-fir)" stroke-width=".9"/>
          <path d="M24.4 27.2Q21.9 25.6 22.4 21.8 M28.7 20.4Q26.9 19.2 27.8 15.6 M33.1 13.5Q32.0 12.8 33.3 9.5 M35.5 27.4Q37.1 29.3 40.7 28.1 M40.9 22.7Q42.0 24.0 45.2 22.4 M46.4 18.1Q47.0 18.8 50.0 16.9 M55.0 21.9Q54.2 20.7 56.6 18.0 M61.0 17.8Q60.3 16.8 62.8 14.3 M67.0 13.7Q66.4 12.9 69.0 10.4 M64.2 17.8Q65.4 19.1 68.6 17.3 M69.4 12.6Q70.6 13.8 73.7 12.0 M74.5 7.5Q75.6 8.5 78.6 6.5 M22.6 35.4Q23.5 32.5 27.3 32.0 M27.3 36.7Q27.9 34.6 31.6 34.4 M31.9 38.1Q32.3 36.7 35.9 37.0 M41.0 31.8Q40.6 34.6 43.9 36.5 M47.0 32.6Q46.8 34.4 50.1 35.9 M53.0 33.5Q52.9 34.5 56.3 35.5 M77.6 19.8Q77.8 18.3 81.4 17.8 M85.3 20.6Q85.4 19.5 88.9 19.2 M92.9 21.5Q93.0 20.5 96.5 20.4 M91.3 11.6Q91.6 13.2 95.2 13.3 M97.5 10.3Q97.9 11.8 101.5 11.8 M103.8 8.9Q104.1 10.2 107.7 10.2" stroke="var(--hud-fir-bright)" stroke-width=".9"/>
        </g>
        <g fill="var(--hud-berry)" stroke="var(--hud-berry-line)" stroke-width=".65">
          <circle cx="25" cy="32" r="4.2"/><circle cx="34" cy="29" r="3.9"/><circle cx="39" cy="35" r="3.6"/>
          <circle cx="44" cy="29" r="2.4"/>
        </g>
        <g fill="white" opacity=".65"><circle cx="23.7" cy="30.6" r="1"/><circle cx="32.8" cy="27.8" r=".9"/><circle cx="37.9" cy="33.8" r=".8"/></g>
      </svg>
      <div class="filter-panel__content">
        <!-- Search Section -->
        <div class="filter-section filter-section--search">
          <HudSearchShell vocabulary data-vocabulary-search :clearable="!!search">
            <input
              :value="search"
              type="text"
              :placeholder="labels.searchPlaceholder"
              :aria-label="labels.searchPlaceholder"
              class="search-input hud-search-input"
              @input="onSearch"
            />
            <template #clear>
            <button
              v-if="search"
              class="search-clear"
              type="button"
              :aria-label="t('vocabulary.clear')"
              @click="emit('update:search', '')"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
            </template>
          </HudSearchShell>
        </div>

        <!-- Add Button Section -->
        <div class="filter-section filter-section--action">
          <button type="button" data-sticky-source data-seasonal-primary class="add-button" @click="emit('create')">
            <span class="add-button__edge" aria-hidden="true"></span>
            <span class="add-button__bg" aria-hidden="true"><HudSeasonalArtwork /></span>
            <span class="add-button__content">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span>{{ labels.addNew }}</span>
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { toRefs } from "vue";
import HudSearchShell from "../../../components/common/HudSearchShell.vue";
import HudSeasonalArtwork from "../../../components/common/HudSeasonalArtwork.vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

const props = defineProps<{
  search: string;
  labels: {
    searchPlaceholder: string;
    addNew: string;
  };
}>();

const emit = defineEmits<{
  (e: "update:search", value: string): void;
  (e: "create"): void;
}>();

const { search, labels } = toRefs(props);

function onSearch(event: Event) {
  const target = event.target as HTMLInputElement;
  emit("update:search", target.value);
}
</script>

<style scoped>
/* Sculpted command HUD: soft contours, metallic layers and vector ornaments.
   Only decorative planes are clipped; the interactive controls stay intact. */
.filter-container {
  --hud-accent: var(--seasonal-accent, theme('colors.primary.600'));
  --hud-highlight: var(--seasonal-highlight, theme('colors.secondary.500'));
  --hud-metal: color-mix(in srgb, var(--hud-accent) 53%, theme('colors.slate.400'));
  --hud-metal-hi: color-mix(in srgb, var(--hud-highlight) 55%, white);
  --hud-star-light: white;
  --hud-base: theme('colors.white');
  --hud-raised: theme('colors.slate.100');
  --hud-recess: theme('colors.slate.50');
  --hud-ink: theme('colors.slate.800');
  --hud-muted: theme('colors.slate.500');
  --hud-shadow: color-mix(in srgb, var(--hud-accent) 20%, theme('colors.slate.300'));
  --hud-action: var(--event-fill-gradient, linear-gradient(155deg, theme('colors.primary.700'), theme('colors.primary.500') 56%, theme('colors.secondary.600')));
  --hud-dock: clamp(200px, 22%, 242px);
  --shell-shape: inset(0 round 23px 19px 23px 19px);
  --action-shape: inset(0 round 15px 22px 15px 22px);
  position: relative;
  min-width: 0;
  margin-top: 12px;
}
.dark .filter-container {
  --hud-base: theme('colors.black');
  --hud-raised: color-mix(in srgb, var(--hud-accent) 15%, theme('colors.gray.950'));
  --hud-recess: theme('colors.gray.950');
  --hud-metal: color-mix(in srgb, var(--hud-accent) 62%, theme('colors.slate.600'));
  --hud-metal-hi: color-mix(in srgb, var(--hud-highlight) 62%, white);
  --hud-ink: theme('colors.slate.100');
  --hud-muted: theme('colors.slate.400');
  --hud-shadow: color-mix(in srgb, var(--hud-accent) 32%, transparent);
}
:global([data-seasonal-event='christmas'] .vocabulary-controls .filter-container) {
  --hud-metal: var(--seasonal-gold);
  --hud-metal-hi: var(--seasonal-highlight);
  --hud-raised: color-mix(in srgb, var(--seasonal-accent) 9%, theme('colors.amber.50'));
  --hud-fir: theme('colors.emerald.800');
  --hud-fir-bright: theme('colors.emerald.600');
  --hud-fir-stem: theme('colors.amber.900');
  --hud-berry: theme('colors.red.600');
  --hud-berry-line: theme('colors.red.900');
  --hud-action: linear-gradient(160deg, theme('colors.red.900'), theme('colors.red.700') 52%, theme('colors.red.800'));
}
:global(.dark [data-seasonal-event='christmas'] .vocabulary-controls .filter-container) {
  --hud-base: theme('colors.black');
  --hud-raised: color-mix(in srgb, var(--seasonal-accent) 19%, theme('colors.black'));
  --hud-recess: color-mix(in srgb, var(--seasonal-accent) 5%, theme('colors.gray.950'));
  --hud-metal: color-mix(in srgb, var(--seasonal-highlight) 69%, theme('colors.amber.900'));
  --hud-metal-hi: theme('colors.amber.200');
  --hud-fir: theme('colors.emerald.700');
  --hud-fir-bright: theme('colors.emerald.400');
  --hud-action: linear-gradient(165deg, theme('colors.red.950') 0%, theme('colors.red.900') 37%, theme('colors.red.700') 72%, theme('colors.red.900') 100%);
}
.filter-frame {
  position: relative;
  isolation: isolate;
}
.filter-panel__bg, .hud-bevel, .filter-panel, .hud-inlay {
  position: absolute;
  clip-path: var(--shell-shape);
  pointer-events: none;
}
.filter-panel__bg {
  inset: 0;
  background: linear-gradient(152deg, var(--hud-metal-hi), var(--hud-metal) 11%, var(--hud-accent) 27%, var(--hud-metal) 51%, var(--hud-metal-hi) 82%, var(--hud-accent));
}
.hud-bevel {
  inset: 1.5px;
  background: linear-gradient(170deg, var(--hud-raised), var(--hud-base) 36%, var(--hud-metal) 98%);
}
.filter-panel {
  inset: 4px;
  background-color: var(--hud-base);
  background-image: linear-gradient(110deg, var(--hud-raised), var(--hud-base) 23%, var(--hud-base) 72%, var(--hud-raised));
}
:global([data-seasonal-event] .seasonal-content .vocabulary-controls .filter-panel),
:global(.dark [data-seasonal-event] .seasonal-content .vocabulary-controls .filter-panel) {
  background-image: linear-gradient(110deg, var(--hud-raised), var(--hud-base) 23%, var(--hud-base) 72%, var(--hud-raised));
}
.hud-inlay {
  inset: 7px;
  background: linear-gradient(100deg, color-mix(in srgb, var(--hud-accent) 23%, transparent), transparent 19% 79%, color-mix(in srgb, var(--hud-accent) 20%, transparent));
  border-top: 1px solid color-mix(in srgb, var(--hud-metal-hi) 60%, transparent);
  border-bottom: 1px solid color-mix(in srgb, var(--hud-accent) 55%, transparent);
}
.hud-shoulder { display: none; }
@media (min-width: 768px) {
  .hud-shoulder {
    display: block;
    position: absolute;
    top: 10px;
    bottom: 10px;
    width: 16%;
    border: 1px solid color-mix(in srgb, var(--hud-metal) 32%, transparent);
    border-right-color: transparent;
    border-radius: 24px 9px 9px 24px;
    background: linear-gradient(95deg, color-mix(in srgb, var(--hud-metal) 12%, transparent), transparent 88%);
    opacity: .85;
    pointer-events: none;
  }
  .hud-shoulder--left { left: 6px; }
  .hud-shoulder--right { right: 6px; transform: scaleX(-1); }
}
.hud-rail {
  position: absolute;
  height: 2px;
  left: 18%;
  right: 18%;
  background: linear-gradient(90deg, transparent, var(--hud-accent) 18%, var(--hud-metal-hi) 46%, var(--hud-accent) 70%, transparent);
  pointer-events: none;
  opacity: .8;
}
.hud-rail--top { top: 10px; }
.hud-rail--bottom { bottom: 10px; opacity: .62; }
.hud-emblem {
  position: absolute;
  display: none;
  color: var(--hud-metal);
  width: 38px;
  height: 38px;
  left: 26px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
}
.hud-emblem svg { display: block; width: 100%; height: 100%; }
.hud-crest {
  position: absolute;
  z-index: 2;
  pointer-events: none;
  color: var(--hud-metal);
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 7px;
  height: 16px;
}
.hud-crest svg { width: 19px; height: 19px; }
.hud-crest__wing {
  display: block;
  height: 3px;
  width: clamp(30px, 6vw, 94px);
  background: linear-gradient(90deg, transparent, var(--hud-metal-hi));
  border-radius: 50% 3px 3px 50%;
}
.hud-crest__wing:last-child { transform: scaleX(-1); }
.hud-sprig {
  display: none;
  position: absolute;
  pointer-events: none;
  z-index: 2;
  width: 75px;
  height: auto;
  bottom: 4px;
}
:global([data-seasonal-event='christmas'] .vocabulary-controls .hud-sprig) { display: block; }
.hud-sprig--left { left: 25px; transform: rotate(8deg); }
.hud-sprig--right { right: 22px; transform: scaleX(-1) rotate(8deg); }
.filter-panel__content {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 11px;
  padding: 18px 16px 23px;
  align-items: center;
}
.filter-section { display: flex; align-items: center; min-width: 0; }
.add-button {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 54px;
  padding: 12px 25px;
  font-size: 15px;
  font-weight: 700;
  color: white;
  border: none;
  border-radius: 16px 22px 16px 22px;
  background: transparent;
  cursor: pointer;
  overflow: visible;
}
.add-button__edge, .add-button__bg {
  position: absolute;
  clip-path: var(--action-shape);
  pointer-events: none;
}
.add-button__edge {
  inset: 0;
  background: linear-gradient(145deg, var(--hud-metal-hi), var(--hud-metal) 30%, var(--hud-accent) 64%, var(--hud-metal-hi));
}
.add-button__bg {
  inset: 2px;
  background: var(--hud-action);
  box-shadow: inset 0 2px 0 color-mix(in srgb, var(--hud-metal-hi) 75%, transparent), inset 0 -3px 0 color-mix(in srgb, var(--hud-metal-hi) 40%, transparent);
}
:global([data-seasonal-event] .seasonal-content .vocabulary-controls .add-button__bg),
:global(.dark [data-seasonal-event] .seasonal-content .vocabulary-controls .add-button__bg) {
  background-image: var(--hud-action);
}
.add-button__edge::before {
  content: "";
  position: absolute;
  inset: 2px;
  background: linear-gradient(90deg, transparent, var(--hud-metal-hi), transparent) center bottom / 75% 1px no-repeat;
}
.add-button__bg::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(165deg, color-mix(in srgb, white 20%, transparent), transparent 50%);
  opacity: .65;
  transition: opacity .2s ease;
}
.add-button:hover .add-button__bg::after { opacity: 1; background: linear-gradient(160deg, color-mix(in srgb, white 31%, transparent), color-mix(in srgb, white 8%, transparent)); }
.add-button:active .add-button__bg::after { opacity: .2; }
.add-button__content {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  text-align: center;
  line-height: 1.3;
}
.add-button__content svg { width: 20px; height: 20px; flex-shrink: 0; transition: transform .24s ease; }
.add-button:hover .add-button__content svg { transform: rotate(90deg); }
.add-button:focus-visible {
  outline: 2px solid var(--hud-accent);
  outline-offset: 3px;
}
/* Global Christmas snow uses real straight ledges. Keep the shared textures
   and the existing seasonal button accessory; never clip either one. */
:global(body[data-seasonal-event='christmas'] .vocabulary-controls .filter-container[data-christmas-snow-bar='shell']) {
  --snow-height: 15px;
  --snow-inset: 30px;
  --snow-position: 13% 0, 51% 0, 89% 0;
}
:global(body[data-seasonal-event='christmas'] .vocabulary-controls [data-vocabulary-search]) {
  --snow-height: 12px;
  --snow-inset: 26px;
  --snow-position: 24% 0, 81% 0;
}
@media (min-width: 768px) {
  .filter-container {
    --shell-shape: polygon(0 24px, 18px 7px, 16% 7px, calc(16% + 12px) 15px, calc(100% - var(--hud-dock) - 28px) 15px, calc(100% - var(--hud-dock) - 14px) 7px, calc(100% - 18px) 7px, 100% 24px, 100% calc(100% - 24px), calc(100% - 18px) calc(100% - 7px), calc(100% - var(--hud-dock) - 20px) calc(100% - 7px), calc(100% - var(--hud-dock) - 32px) calc(100% - 12px), calc(50% + 20px) calc(100% - 12px), calc(50% + 10px) 100%, calc(50% - 10px) 100%, calc(50% - 20px) calc(100% - 12px), calc(16% + 12px) calc(100% - 12px), 16% calc(100% - 7px), 18px calc(100% - 7px), 0 calc(100% - 24px));
    --action-shape: inset(0 round 16px 23px 16px 23px);
  }
  .filter-panel__content {
    grid-template-columns: minmax(0, 1fr) var(--hud-dock);
    gap: 13px;
    min-height: 112px;
    padding: 25px 38px 26px 72px;
  }
  .hud-emblem { display: block; }
  :global(body[data-seasonal-event='christmas'] .vocabulary-controls .filter-frame::before),
  :global(body[data-seasonal-event='christmas'] .vocabulary-controls .filter-frame::after) {
    content: "";
    position: absolute;
    height: 15px;
    z-index: 3;
    top: calc(7px - 15px * 13 / 22);
    pointer-events: none;
    background: var(--christmas-snow-a) center / min(85%, 66px) 15px no-repeat;
  }
  :global(body[data-seasonal-event='christmas'] .vocabulary-controls .filter-frame::before) { left: 33px; width: calc(16% - 36px); }
  :global(body[data-seasonal-event='christmas'] .vocabulary-controls .filter-frame::after) { right: 36px; width: calc(var(--hud-dock) - 28px); background-image: var(--christmas-snow-c); }
   .hud-rail--top { top: 16px; }
  .hud-rail--bottom { bottom: 13px; }
  .hud-sprig { width: 76px; bottom: 9px; }
  .hud-sprig--left { left: 25px; }
  .hud-sprig--right { right: 29px; }
  .add-button { height: 58px; min-height: 58px; }
  :global(body[data-seasonal-event='christmas'] .vocabulary-controls .filter-container[data-christmas-snow-bar='shell']::before) {
    top: calc(15px - var(--snow-height) * 13 / 22);
    inset-inline: calc(16% + 17px) calc(var(--hud-dock) + 35px);
    background-size: min(22%, 64px) var(--snow-height), min(18%, 48px) var(--snow-height), min(23%, 62px) var(--snow-height);
  }
}
@media (max-width: 767px) {
  .hud-sprig { width: 54px; bottom: 0; }
  .hud-sprig--left { left: 16px; }
  .hud-sprig--right { right: 16px; }
  .hud-rail--top { top: 6px; }
  .hud-rail--bottom { bottom: 6px; }
}
@media (prefers-reduced-motion: reduce) {
  .add-button__bg::after, .add-button__content svg { transition: none; }
}

/* Keep the stepped ledges and central crest, but blend each transition
   with a true curve instead of an acute polygon vertex. */
@supports (clip-path: shape(from 0 0, line to 100% 100%, close)) {
  @media (min-width: 768px) {
    .filter-container {
      --shell-shape: shape(
        from 27px 7px,
        line to calc(16% - 8px) 7px,
        curve to calc(16% + 20px) 15px with 16% 7px / calc(16% + 8px) 15px,
        line to calc(100% - var(--hud-dock) - 34px) 15px,
        curve to calc(100% - var(--hud-dock) - 8px) 7px with calc(100% - var(--hud-dock) - 24px) 15px / calc(100% - var(--hud-dock) - 19px) 7px,
        line to calc(100% - 27px) 7px,
        curve to 100% 35px with calc(100% - 9px) 7px / 100% 20px,
        line to 100% calc(100% - 35px),
        curve to calc(100% - 27px) calc(100% - 7px) with 100% calc(100% - 20px) / calc(100% - 9px) calc(100% - 7px),
        line to calc(100% - var(--hud-dock) - 16px) calc(100% - 7px),
        curve to calc(100% - var(--hud-dock) - 38px) calc(100% - 12px) with calc(100% - var(--hud-dock) - 25px) calc(100% - 7px) / calc(100% - var(--hud-dock) - 30px) calc(100% - 12px),
        line to calc(50% + 26px) calc(100% - 12px),
        curve to calc(50% + 8px) 100% with calc(50% + 18px) calc(100% - 12px) / calc(50% + 17px) 100%,
        line to calc(50% - 8px) 100%,
        curve to calc(50% - 26px) calc(100% - 12px) with calc(50% - 17px) 100% / calc(50% - 18px) calc(100% - 12px),
        line to calc(16% + 20px) calc(100% - 12px),
        curve to calc(16% - 8px) calc(100% - 7px) with calc(16% + 8px) calc(100% - 12px) / 16% calc(100% - 7px),
        line to 27px calc(100% - 7px),
        curve to 0 calc(100% - 35px) with 9px calc(100% - 7px) / 0 calc(100% - 20px),
        line to 0 35px,
        curve to 27px 7px with 0 20px / 9px 7px, close
      );
      --action-shape: shape(
        from 24px 0, line to calc(100% - 20px) 0,
        curve to 100% 19px with calc(100% - 7px) 0 / 100% 8px,
        line to calc(100% - 8px) calc(100% - 16px),
        curve to calc(100% - 29px) 100% with calc(100% - 12px) calc(100% - 5px) / calc(100% - 17px) 100%,
        line to 16px 100%,
        curve to 0 calc(100% - 17px) with 5px 100% / 0 calc(100% - 7px),
        line to 8px 16px,
        curve to 24px 0 with 11px 5px / 16px 0, close
      );
    }
  }
}
</style>
