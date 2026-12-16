<template>
  <button
    type="button"
    class="auth-password-toggle absolute right-0 top-1/2 z-[1] flex h-[36px] w-[36px] -translate-y-1/2 items-center justify-end rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-primary-400"
    :aria-label="label"
    :title="label"
    :aria-controls="inputId"
    @click="emit('toggle')"
  >
    <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      <path v-if="visible" d="m3 3 18 18" />
    </svg>
  </button>
</template>

<script setup lang="ts">
defineProps<{ visible: boolean; label: string; inputId: string }>();
const emit = defineEmits<{ toggle: [] }>();
</script>
