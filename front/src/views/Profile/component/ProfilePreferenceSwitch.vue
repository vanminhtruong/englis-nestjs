<template>
  <button
    type="button"
    role="switch"
    :aria-checked="enabled"
    :aria-busy="saving"
    :aria-labelledby="labelId"
    :aria-describedby="descriptionId"
    :disabled="saving || locked"
    :class="saving ? 'cursor-wait' : locked ? 'cursor-not-allowed' : undefined"
    class="grid min-h-[44px] shrink-0 place-items-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 disabled:opacity-60"
    @click="$emit('change', !enabled)"
  >
    <span
      aria-hidden="true"
      :data-seasonal-profile-switch-track="seasonal ? '' : undefined"
      class="relative h-[32px] w-[56px] rounded-full ring-1 ring-inset motion-safe:transition-colors"
      :class="enabled ? 'bg-gradient-to-r from-primary-700 to-primary-600 ring-primary-600 dark:from-primary-600 dark:to-secondary-600 dark:ring-primary-400/30' : 'bg-gray-300 ring-gray-400/50 dark:bg-gray-700 dark:ring-white/15'"
    >
      <span
        class="absolute left-[4px] top-[4px] grid h-[24px] w-[24px] place-items-center rounded-full bg-white shadow-md motion-safe:transition-transform"
        :class="{ 'translate-x-[24px]': enabled }"
      >
        <svg v-if="enabled" class="h-3.5 w-3.5 text-primary-700" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m3.5 8 3 3 6-6" />
        </svg>
      </span>
    </span>
  </button>
</template>

<script setup lang="ts">
defineProps<{ enabled: boolean; saving: boolean; labelId: string; descriptionId: string; seasonal?: boolean; locked?: boolean }>()
defineEmits<{ change: [enabled: boolean] }>()
</script>
