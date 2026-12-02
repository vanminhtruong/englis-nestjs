<template>
  <svg
    class="profile-avatar-frame"
    :data-profile-avatar-frame="eventId"
    viewBox="-12 -12 224 224"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <clipPath :id="portraitClipId">
        <path
          clip-rule="evenodd"
          d="M-12-12H212V212H-12ZM100 21.5a78.5 78.5 0 1 0 0 157 78.5 78.5 0 1 0 0-157Z"
        />
      </clipPath>
      <linearGradient :id="rimId" x1="10%" y1="6%" x2="85%" y2="98%">
        <stop offset="0" stop-color="var(--seasonal-accent)" />
        <stop offset=".24" stop-color="var(--frame-bright)" />
        <stop offset=".46" stop-color="var(--seasonal-highlight)" />
        <stop offset=".66" stop-color="var(--seasonal-accent)" />
        <stop offset=".85" stop-color="var(--frame-bright)" />
        <stop offset="1" stop-color="var(--seasonal-highlight)" />
      </linearGradient>
      <linearGradient :id="petalId" x1="15%" y1="0%" x2="70%" y2="100%">
        <stop offset="0" stop-color="var(--frame-petal-light, var(--frame-bright))" />
        <stop offset=".42" stop-color="var(--frame-petal-mid, var(--seasonal-accent))" />
        <stop offset="1" stop-color="var(--frame-deep)" />
      </linearGradient>
      <linearGradient :id="metalId" x1="0%" y1="0%" x2="85%" y2="100%">
        <stop offset="0" stop-color="var(--frame-bright)" />
        <stop offset=".46" stop-color="var(--frame-metal-mid, var(--seasonal-highlight))" />
        <stop offset="1" stop-color="var(--frame-lustre)" />
      </linearGradient>

      <path :id="sparkId" d="M0-7 1.8-1.8 7 0 1.8 1.8 0 7-1.8 1.8-7 0-1.8-1.8Z" />

      <template v-if="eventId === 'christmas'">
        <g :id="sprigId" stroke-linecap="round">
          <path
            d="M-21 8-15 2-20-3-11 0-13-7-4-3-5-11 3-5 6-12 11-6
               22-8 17-2 22 0 14 4 16 7 6 7 8 11-4 9-2 13-13 10-14 13Z"
            fill="var(--wreath-green)"
          />
          <path
            d="M-19 9Q1 0 20-7M-14 7l-5-8m12 5-6-10m12 7-4-11m10 9 1-11m4 8 5-7
               M-12 6l-5 6m10-9-6 9m12-11-3 10m10-13-2 10m9-13-2 8"
            fill="none" stroke="var(--wreath-branch)" stroke-width="1.25"
          />
          <path
            d="M-13 6-17 1m11 3-5-7m11 4-3-6m9 3 2-5m-6 9-3 6m11-10-2 4"
            fill="none" stroke="var(--wreath-tip)" stroke-width=".95"
          />
        </g>
        <g :id="berriesId" :fill="petal" stroke="var(--frame-deep)" stroke-width=".8">
          <circle cx="-4" cy="-2" r="3.9" />
          <circle cx="3" cy="-3" r="3.7" />
          <circle cy="3" r="4.1" />
          <path d="M-5-3.5h.7m5.8 0h.7M-1 1h.7" stroke="var(--frame-paper)" stroke-linecap="round" />
        </g>
        <path
          :id="snowflakeId"
          d="M0-8V8M-7-4l14 8m0-8-14 8M-2-6l2 2 2-2m-4 12 2-2 2 2
             M-6-1l2-1v-2m10 5-2 1v2M4-4v2l2 1m-10 5V2l-2-1"
          fill="none" stroke="var(--frame-snow)" stroke-linecap="round" stroke-width="1.2"
        />
      </template>

      <g
        :id="ornamentId"
        fill="none"
        stroke="var(--frame-deep)"
        stroke-width="1"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <template v-if="eventId === 'newYear'">
          <path
            d="M0-14v6m0 15v7m-14-14h6M7 0h7M-10-10l4 4m12 12 4 4
               M-10 10l4-4M6-6l4-4"
            stroke="var(--seasonal-highlight)" stroke-width="2.4"
          />
          <path d="M0-8 2.2-2.2 8 0 2.2 2.2 0 8-2.2 2.2-8 0-2.2-2.2Z" :fill="metal" />
          <path d="M-14-8v2m22-9h2m3 21v2m-22 6h2" stroke="var(--seasonal-accent)" stroke-width="1.8" />
          <circle r="1.4" fill="var(--frame-bright)" stroke="none" />
        </template>

        <template v-else-if="eventId === 'tet'">
          <path d="M0-15q3 0 3 2.5V-11M0 8v4m-2 0v4m4-4v4" stroke="var(--seasonal-highlight)" stroke-width="1.6" />
          <path d="M-5-10C-14-10-16 5-6 8H6C16 5 14-10 5-10Z" :fill="petal" />
          <path d="M-5-10c-5 4-5 14-1 18M0-10v18m5-18c5 4 5 14 1 18" stroke="var(--frame-bright)" opacity=".85" />
          <path d="M-6-12h12v3H-6zm0 19h12v3H-6z" :fill="metal" />
          <path d="M-3 13h6" stroke="var(--seasonal-highlight)" />
        </template>

        <template v-else-if="eventId === 'womensDay'">
          <path d="M0 7q1 4-2 8m1-4q-7 0-11-5 8-2 11 5m2 1q4-6 10-5-2 5-10 5" fill="var(--seasonal-ink)" />
          <path
            d="M-11-2q-2-5 3-8 1-5 7-4 4-2 8 2 7 1 6 7 1 7-6 10-7 4-14-1-4-2-4-6Z"
            :fill="petal"
          />
          <path d="M-8-10q2 5 9 5 9 0 8 5-5 6-12 3-5-2-6-6M7-12q-6-3-10 2 0 5 6 4 4-1 2-4" stroke="var(--frame-bright)" opacity=".9" />
          <path d="M-10-2q2 6 10 8" stroke="var(--seasonal-highlight)" />
        </template>

        <template v-else-if="eventId === 'hungKings'">
          <circle r="14" :fill="metal" />
          <circle r="11.4" />
          <circle r="9.6" stroke-width="1.2" stroke-dasharray=".5 1.7" />
          <path
            d="M0-8 1.5-3.4 5.7-5.7 3.4-1.5 8 0 3.4 1.5 5.7 5.7 1.5 3.4
               0 8-1.5 3.4-5.7 5.7-3.4 1.5-8 0-3.4-1.5-5.7-5.7-1.5-3.4Z"
            fill="var(--frame-deep)" stroke="none"
          />
          <circle r="1.5" fill="var(--frame-bright)" stroke="none" />
        </template>

        <template v-else-if="eventId === 'aprilMay'">
          <path d="M3 11q4-7 11-10m-7 5q0-5 4-6 0 4-4 6m3-2q3-2 6 0-2 3-6 0" fill="var(--seasonal-ink)" />
          <path
            d="M-13 1q5 1 9-1-7-6-8-13 8 6 14 7 1-5 6-4 2 .5 3 2l4 1-4 2
               Q10 6 2 8q-8 2-14-1l4-3-6-1Z"
            fill="var(--frame-paper)"
          />
          <path d="M-11-10q4 8 12 10M-5-4l4 2M-8 5q6 2 11-1" stroke="var(--frame-lustre)" />
          <circle cx="8.5" cy="-7.5" r=".8" fill="var(--frame-deep)" stroke="none" />
        </template>

        <template v-else-if="eventId === 'nationalDay'">
          <path d="M-12-12v26" stroke="var(--seasonal-highlight)" stroke-width="2.1" />
          <circle cx="-12" cy="-12.5" r="1.7" :fill="metal" />
          <path d="M-11-10Q-5-13 1-10t13 0V5Q6 8 0 5t-11 0Z" :fill="petal" />
          <path d="M2-8 3.35-4.3 7.3-4.2 4.2-1.8 5.4 2 2-.25-1.4 2-.2-1.8-3.3-4.2 .65-4.3Z" fill="var(--seasonal-highlight)" stroke="none" />
          <path d="M-9 3Q-4 1 0 3t12 0" stroke="var(--frame-bright)" opacity=".7" />
        </template>

        <template v-else-if="eventId === 'midAutumn'">
          <path d="M1-14C-7-16-14-9-14 0a14 14 0 0 0 26 7C2 10-6 1-3-8q1-3 4-6Z" :fill="metal" />
          <path d="M-11 0q0 9 8 11" stroke="var(--frame-bright)" stroke-width="1.3" />
          <path d="m8-11 1.3 3.6 3.7 1.4-3.7 1.3L8-1l-1.3-3.7L3-6l3.7-1.4z" :fill="metal" />
          <circle cx="13" cy="1" r="1.4" fill="var(--seasonal-accent)" stroke="none" />
        </template>

        <template v-else-if="eventId === 'vietnamWomensDay'">
          <path d="M-14 7q8-2 14 2 6-4 14-2-4 6-14 6t-14-6Z" fill="var(--seasonal-ink)" />
          <path d="M0 9C-10 8-14 2-14-5q8 1 14 8 6-7 14-8C14 2 10 8 0 9Z" :fill="petal" />
          <path d="M0 9C-8 4-10-4-6-10l6 7 6-7C10-4 8 4 0 9Z" :fill="metal" />
          <path d="M0 8C-6 3-5-8 0-14 5-8 6 3 0 8Z" :fill="petal" />
          <path d="M0-10q2 8 0 15" stroke="var(--frame-bright)" />
        </template>

        <template v-else-if="eventId === 'halloween'">
          <path d="M-2-8q-1-5 4-7l2 2q-3 1-3 5" fill="var(--seasonal-ink)" />
          <path d="M0-8C-10-13-16-5-14 3q2 9 14 9t14-9C16-5 10-13 0-8Z" :fill="petal" />
          <path d="M-6-8q-9 4-4 15M6-8q9 4 4 15" stroke="var(--frame-bright)" />
          <path d="m-5-4-3 5h5zm10 0L3 1h5zM-8 4q8 5 16 0-3 5-8 5t-8-5Z" fill="var(--frame-deep)" stroke="none" />
          <path d="m-2 6 .4-1.4m4 1.4.3-1.6" stroke="var(--seasonal-highlight)" />
        </template>

        <template v-else-if="eventId === 'teachersDay'">
          <path d="M-15-8q8-3 15 1 7-4 15-1v18q-8-3-15 1-7-4-15-1Z" :fill="petal" />
          <path d="M-13-10q7-2 13 2 6-4 13-2V7q-7-2-13 2-6-4-13-2Z" fill="var(--frame-paper)" />
          <path d="M0-8V9m-10-15q4-.5 7 1m-7 2q4-.5 7 1m-7 2q4-.5 7 1m6-6q3-1.5 7-1m-7 4q3-1.5 7-1m-7 4q3-1.5 7-1" stroke="var(--frame-lustre)" />
          <path d="M5-9v8l2-1.5L9-1V-10" fill="var(--seasonal-accent)" />
        </template>

        <template v-else-if="eventId === 'christmas'">
          <path
            d="M0-7q-7 1-15-6l3 6-3 1 5 2-2 2q7 0 12-3
               M0-7q7 1 15-6l-3 6 3 1-5 2 2 2q-7 0-12-3"
            fill="var(--wreath-branch)"
          />
          <path d="M-10-9-2-6m12-3L2-6" stroke="var(--frame-snow)" opacity=".65" />
          <path d="M-7-6q7-7 14 0l1 8 4 4q-12 5-24 0l4-4Z" :fill="metal" />
          <path d="M-5-3q-1 5-4 7M-10 7q10 2 20 0" stroke="var(--frame-bright)" />
          <path d="M-3 8q0 5 3 5t3-5" :fill="petal" />
          <circle cx="-2.2" cy="-8.5" r="2.7" :fill="petal" />
          <circle cx="2.2" cy="-8.5" r="2.7" :fill="petal" />
        </template>
      </g>
    </defs>

    <g v-if="eventId === 'christmas'" :clip-path="portraitClip">
      <circle cx="100" cy="100" r="86" fill="none" stroke="var(--wreath-shadow)" stroke-width="11" />
      <use
        v-for="angle in sprigAngles"
        :key="angle"
        :href="sprig"
        :transform="'rotate(' + angle + ' 100 100) translate(100 11)'"
      />
      <circle
        cx="100" cy="100" r="93" fill="none" :stroke="metal" stroke-width="2"
        stroke-dasharray="1 19" stroke-linecap="round"
      />
      <use
        v-for="angle in berryAngles"
        :key="angle"
        :href="berries"
        :transform="'rotate(' + angle + ' 100 100) translate(100 11)'"
      />
      <use :href="snowflake" transform="translate(100 2)" />
      <use :href="snowflake" transform="translate(4 110) scale(.8)" />
      <use :href="snowflake" transform="translate(196 89) scale(.85)" />

      <use :href="ornament" transform="translate(37 33) rotate(-15) scale(1.12)" />
      <use :href="ornament" transform="translate(165 35) rotate(18) scale(1.02)" />
      <g transform="translate(100 189)" stroke="var(--frame-deep)" stroke-width="1.15">
        <path
          d="M-2 2q-4 15-18 17l6-8-8-2Q-9 6-6 0m8 2q4 15 18 17l-6-8 8-2Q9 6 6 0"
          :fill="petal"
        />
        <path
          d="M-3-2C-13-10-26-13-27-5c-2 13 14 13 24 7m6-4C13-10 26-13 27-5
             29 8 13 8 3 2"
          :fill="petal"
        />
        <path
          d="M-5-2Q-14-5-21-3m26 1q9-3 16-1M-13 11l6-6m20 6-6-6"
          fill="none" stroke="var(--frame-metal-mid)" stroke-linecap="round" opacity=".82"
        />
        <rect x="-5" y="-5" width="10" height="10" rx="3" :fill="metal" />
      </g>
    </g>

    <g v-else :clip-path="portraitClip">
      <circle
        cx="100" cy="100" r="79" fill="none" stroke="var(--seasonal-ink)"
        stroke-width="1.1" opacity=".57"
      />

      <g v-if="eventId === 'newYear'" fill="none" stroke-linecap="round">
        <path d="M19 75a85 85 0 0 1 123-49M181 125a85 85 0 0 1-123 49" :stroke="rim" stroke-width="5.5" />
        <path d="M14 80a89 89 0 0 1 101-68m71 108a89 89 0 0 1-101 68" :stroke="metal" stroke-width="1.8" />
        <path d="M137 17a91 91 0 0 1 50 57M63 183a91 91 0 0 1-50-57" stroke="var(--seasonal-accent)" stroke-width="2.1" stroke-dasharray="1 6" />
        <use :href="spark" transform="translate(55 18) scale(.65)" :fill="metal" />
        <use :href="spark" transform="translate(145 182) scale(.65)" :fill="metal" />
      </g>

      <g v-else-if="eventId === 'tet'" fill="none">
        <circle cx="100" cy="100" r="87" stroke="var(--seasonal-accent)" stroke-width="10" />
        <circle cx="100" cy="100" r="87" :stroke="metal" stroke-width="3" stroke-dasharray="3.5 6" />
        <circle cx="100" cy="100" r="96" :stroke="rim" stroke-width="1.6" />
        <path d="M81 14q19-14 38 0m-31 0q12-8 24 0M81 186q19 14 38 0m-31 0q12 8 24 0" :stroke="metal" stroke-width="2.1" />
        <use :href="spark" transform="translate(100 4)" :fill="metal" />
        <use :href="spark" transform="translate(100 196)" :fill="metal" />
      </g>

      <g v-else-if="eventId === 'womensDay'" fill="none">
        <path d="M179 72C171 26 94-13 43 34M21 128c8 46 85 85 136 38" :stroke="rim" stroke-width="3.8" stroke-linecap="round" />
        <path
          d="M171 55q-13-2-20-16 17 4 20 16Zm-30-28q-15 3-25-9 16-2 25 9ZM28 146q13 2 20 16-17-4-20-16Zm31 28q15-3 25 9-16 2-25-9Z"
          :fill="petal"
        />
        <path d="M13 86q-7 25 4 48m170-20q7-25-4-48" :stroke="metal" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round" />
      </g>

      <g v-else-if="eventId === 'hungKings'" fill="none">
        <circle cx="100" cy="100" r="88" :stroke="metal" stroke-width="13" />
        <circle cx="100" cy="100" r="84" stroke="var(--frame-deep)" stroke-width="1.6" stroke-dasharray="1 2" />
        <circle cx="100" cy="100" r="92" stroke="var(--frame-deep)" stroke-width="3" stroke-dasharray="4 2" opacity=".65" />
        <circle cx="100" cy="100" r="96" :stroke="metal" stroke-width="2" />
        <path d="m72 17 8-6 3 4 7-5 3 4 7-5 7 5 3-4 7 5 3-4 8 6m-56 166 8 6 3-4 7 5 3-4 7 5 7-5 3 4 7-5 3 4 8-6" stroke="var(--frame-deep)" stroke-width="1.4" stroke-linejoin="round" />
      </g>

      <g v-else-if="eventId === 'aprilMay'" fill="none" stroke-linecap="round">
        <path d="M10 110C1 67 44 18 89 14c17-2 39 1 54 12M190 90c9 43-34 92-79 96-17 2-39-1-54-12" :stroke="rim" stroke-width="5" />
        <path d="M6 96C9 59 38 25 73 16m121 88c-3 37-32 71-67 80M18 122q9 26 28 45m136-89q-9-26-28-45" :stroke="metal" stroke-width="2" />
        <path d="M14 95q1-12 9-21 1 15-9 21m172 10q-1 12-9 21-1-15 9-21" :fill="metal" />
      </g>

      <g v-else-if="eventId === 'nationalDay'" fill="none">
        <path d="M23 49C55 9 141-11 178 45L168 55C134 9 65 23 33 60Zm154 102C145 191 59 211 22 155l10-10c34 46 103 32 135-5Z" :fill="petal" />
        <path d="M27 53C63 13 138 4 173 50M173 147c-36 40-111 49-146 3" :stroke="metal" stroke-width="2.3" />
        <path d="M14 78a89 89 0 0 0 9 65m163-21a89 89 0 0 0-9-65" :stroke="rim" stroke-width="3.5" stroke-linecap="round" />
        <path d="m100 1 2.4 5.6 6 .5-4.6 4 1.4 6-5.2-3.1-5.2 3.1 1.4-6-4.6-4 6-.5Z" :fill="metal" />
      </g>

      <g v-else-if="eventId === 'midAutumn'" fill="none">
        <path d="M58 24A87 87 0 1 0 159 165 100 100 0 0 1 58 24Z" :fill="metal" opacity=".36" />
        <path d="M58 24A87 87 0 1 0 159 165" :stroke="rim" stroke-width="4" stroke-linecap="round" />
        <path d="M75 14a90 90 0 0 1 113 93" :stroke="metal" stroke-width="1.8" stroke-dasharray="1 5" stroke-linecap="round" />
        <use :href="spark" transform="translate(126 14) scale(.72)" :fill="metal" />
        <use :href="spark" transform="translate(195 119) scale(.58)" :fill="rim" />
        <use :href="spark" transform="translate(71 187) scale(.53)" :fill="metal" />
      </g>

      <g v-else-if="eventId === 'vietnamWomensDay'" fill="none">
        <path
          d="M13 123Q-3 98 14 73q2-28 27-35Q58 9 86 14q30-18 55 2 29 2 39 29
             24 19 17 47 11 29-11 52-5 28-34 36-24 24-54 16-30 8-52-15-29-7-35-33Z"
          :stroke="rim" stroke-width="3.6"
        />
        <path d="M27 62q14-6 16-23m130 101q-14 6-16 23M76 20q24-13 48 0m-48 160q24 13 48 0" :stroke="metal" stroke-width="2.5" stroke-linecap="round" />
        <path d="M11 91q11 9 0 18-7-9 0-18m178 0q-11 9 0 18 7-9 0-18" :fill="petal" />
      </g>

      <g v-else-if="eventId === 'halloween'" fill="none">
        <path d="M100 11a89 89 0 0 1 83 57m6 41a89 89 0 0 1-86 80M100 189a89 89 0 0 1-83-57m-6-41a89 89 0 0 1 86-80" :stroke="rim" stroke-width="5" stroke-linecap="round" />
        <path
          d="M19 25 4 47m15-22 4 29m-4-29 31 1m-31-1 19 13M10 39q6 2 11 9m-7-15q4 1 7 7 6-7 14-5m-14 13q7-9 17-10 4-7 12-12
             M181 175l15-22m-15 22-4-29m4 29-31-1m31 1-19-13m28-1q-6-2-11-9m7 15q-4-1-7-7-6 7-14 5m14-13q-7 9-17 10-4 7-12 12"
          stroke="var(--seasonal-ink)" stroke-width="1.35" stroke-linecap="round"
        />
      </g>

      <g v-else stroke-linejoin="round" fill="none">
        <path d="M100 10C149-4 197 33 195 97c2 51-31 92-95 92-64 0-97-41-95-92C3 33 51-4 100 10Z" :stroke="rim" stroke-width="5" />
        <path d="M100 15C55 0 17 31 12 75m88-60c45-15 83 16 88 60m-88 107c-43 2-81-23-87-61m87 61c43 2 81-23 87-61" :stroke="metal" stroke-width="1.8" stroke-linecap="round" />
        <path d="M23 140q-4-15-3-25m7 31q-4-15-3-25m153 19q4-15 3-25m-7 31q4-15 3-25" stroke="var(--seasonal-accent)" stroke-width="1.5" stroke-linecap="round" />
      </g>

      <use
        v-for="placement in ornaments"
        :key="placement"
        :href="ornament"
        :transform="placement"
      />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed, useId } from "vue";
import type { SeasonalEvent } from "../../../utils/seasonalCalendar";

const props = defineProps<{ eventId: SeasonalEvent["id"] }>();

const id = useId();
const portraitClipId = id + "-portrait-clip";
const rimId = id + "-rim";
const petalId = id + "-petal";
const metalId = id + "-metal";
const sparkId = id + "-spark";
const sprigId = id + "-sprig";
const berriesId = id + "-berries";
const snowflakeId = id + "-snowflake";
const ornamentId = id + "-ornament";

const portraitClip = "url(#" + portraitClipId + ")";
const rim = "url(#" + rimId + ")";
const petal = "url(#" + petalId + ")";
const metal = "url(#" + metalId + ")";
const spark = "#" + sparkId;
const sprig = "#" + sprigId;
const berries = "#" + berriesId;
const snowflake = "#" + snowflakeId;
const ornament = "#" + ornamentId;
const sprigAngles = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
const berryAngles = [20, 69, 117, 151, 219, 253, 298, 340];

const ornamentPositions = {
  newYear: ["translate(154 25) scale(1.12)", "translate(46 175) scale(.95)"],
  tet: ["translate(23 52) scale(1.08)", "translate(177 52) scale(1.08)"],
  womensDay: [
    "translate(40 30) rotate(-19) scale(1.1)",
    "translate(160 170) rotate(16)",
    "translate(55 175) scale(.55)",
  ],
  hungKings: ["translate(11 100) scale(1.02)", "translate(189 100) scale(1.02)"],
  aprilMay: ["translate(158 30) rotate(-11) scale(1.13)", "translate(42 170) rotate(-13) scale(.94)"],
  nationalDay: ["translate(27 48) rotate(-12)", "translate(178 152) rotate(8)"],
  midAutumn: ["translate(165 34) rotate(10) scale(1.12)"],
  vietnamWomensDay: [
    "translate(100 10) scale(.91)",
    "translate(100 188) scale(1.16)",
    "translate(30 159) rotate(-20) scale(.63)",
    "translate(170 159) rotate(20) scale(.63)",
  ],
  halloween: ["translate(160 32) rotate(11) scale(1.1)", "translate(40 168) rotate(-8)"],
  teachersDay: ["translate(100 190) scale(1.22)", "translate(100 9) scale(.76)"],
  christmas: [],
} satisfies Record<SeasonalEvent["id"], string[]>;

const ornaments = computed(() => ornamentPositions[props.eventId]);
</script>

<style scoped>
.profile-avatar-frame {
  --frame-bright: color-mix(in srgb, var(--seasonal-highlight) 46%, theme('colors.white'));
  --frame-deep: color-mix(in srgb, var(--seasonal-accent) 48%, theme('colors.gray.950'));
  --frame-lustre: color-mix(in srgb, var(--seasonal-highlight) 54%, var(--seasonal-ink));
  --frame-paper: color-mix(in srgb, var(--seasonal-highlight) 18%, theme('colors.white'));

  position: absolute;
  z-index: 1;
  inset: -1.6875rem;
  width: calc(100% + 3.375rem);
  height: calc(100% + 3.375rem);
  pointer-events: none;
}

/* These colors are sampled from the Christmas edge artwork used in both themes. */
.profile-avatar-frame[data-profile-avatar-frame="christmas"] {
  --wreath-shadow: #182e1b;
  --wreath-green: #323b0d;
  --wreath-branch: #575b25;
  --wreath-tip: #757c41;
  --frame-deep: #4f0200;
  --frame-petal-mid: #77141a;
  --frame-petal-light: #bd4144;
  --frame-lustre: #604923;
  --frame-metal-mid: #ad8449;
  --frame-bright: #ffe9c8;
  --frame-paper: #fff0cf;
  --frame-snow: #dad7db;
}
</style>
