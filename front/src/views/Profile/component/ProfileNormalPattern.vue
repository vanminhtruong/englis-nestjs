<template>
  <section v-scroll-reveal aria-labelledby="normal-pattern-title" data-normal-pattern-preference
    class="mt-5 flex min-w-0 flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/5 sm:mt-8 sm:flex-row sm:items-center sm:justify-between sm:p-6">
    <div class="flex min-w-0 items-start gap-3 sm:gap-4">
      <span aria-hidden="true" class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-primary-200 bg-gradient-to-br from-primary-50 to-secondary-100 text-primary-700 dark:border-primary-400/25 dark:from-primary-900/40 dark:to-secondary-900/30 dark:text-primary-200 sm:h-14 sm:w-14">
        <svg class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2 12c4-8 7 8 11 0s7-8 9 0M2 17c4-8 7 8 11 0s7-8 9 0M2 7c4-8 7 8 11 0s7-8 9 0" />
        </svg>
      </span>
      <div class="min-w-0">
        <h2 id="normal-pattern-title" class="text-lg font-bold leading-tight text-gray-900 dark:text-white sm:text-xl">{{ t('profile.normalPattern.title') }}</h2>
        <p id="normal-pattern-description" class="mt-1.5 text-sm leading-relaxed text-gray-600 dark:text-gray-300">{{ t('profile.normalPattern.description') }}</p>
        <p v-if="activeEvent" class="mt-2 text-xs leading-relaxed text-gray-600 dark:text-gray-300">{{ t('profile.normalPattern.deferred') }}</p>
      </div>
    </div>
    <div class="flex shrink-0 items-center justify-between gap-4 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-1 dark:border-white/10 dark:bg-black/25">
      <span aria-hidden="true" class="inline-flex items-center gap-2 text-sm font-semibold" :class="enabled ? 'text-primary-700 dark:text-primary-200' : 'text-gray-600 dark:text-gray-300'">
        <span class="h-2 w-2 shrink-0 rounded-full" :class="enabled ? 'bg-primary-500 dark:bg-primary-400' : 'bg-gray-400 dark:bg-gray-500'" />
        {{ t(enabled ? 'profile.normalPattern.enabled' : 'profile.normalPattern.disabled') }}
      </span>
      <ProfilePreferenceSwitch :enabled="enabled" :saving="saving" label-id="normal-pattern-title" description-id="normal-pattern-description" @change="$emit('change', $event)" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { inject } from 'vue'
import { useI18n } from 'vue-i18n'
import { seasonalActiveEventKey } from '../../../composables/useSeasonalCalendar'
import ProfilePreferenceSwitch from './ProfilePreferenceSwitch.vue'

defineProps<{ enabled: boolean; saving: boolean }>()
defineEmits<{ change: [enabled: boolean] }>()
const { t } = useI18n()
const activeEvent = inject(seasonalActiveEventKey)
</script>
