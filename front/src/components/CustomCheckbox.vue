<template>
  <div class="relative inline-flex items-center">
    <input
      :id="id"
      type="checkbox"
      :checked="checked"
      :disabled="disabled"
      :aria-label="ariaLabel"
      @change="$emit('change', $event)"
      class="peer sr-only"
    />
    <label v-if="touchTarget" :for="id" data-checkbox-hit
      class="group grid h-[44px] w-[44px] place-items-center rounded-xl transition-colors hover:bg-primary-50 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500/60 dark:hover:bg-white/10 motion-reduce:transition-none"
      :class="disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'"
    >
      <span data-checkbox-visual :data-checked="checked"
        class="grid h-6 w-6 place-items-center rounded-[.55rem] border-[1.5px] transition-colors motion-reduce:transition-none"
        :class="checked
          ? 'border-primary-600 bg-gradient-to-br from-primary-600 to-secondary-600 text-white'
          : 'border-gray-300 bg-white text-transparent group-hover:border-primary-500 dark:border-white/30 dark:bg-white/5'"
      >
        <svg v-if="checked" data-checkbox-tick width="15" height="15" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>
      </span>
    </label>
    <label v-else
      :for="id"
      class="relative flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg border-2 transition-all duration-300 ease-out border-gray-300 dark:border-gray-600 hover:border-primary-400 dark:hover:border-primary-500 hover:scale-110 hover:shadow-lg hover:shadow-primary-500/30 peer-checked:border-primary-500 peer-checked:bg-gradient-to-br peer-checked:from-primary-500 peer-checked:to-secondary-500 peer-checked:shadow-lg peer-checked:shadow-primary-500/40 peer-focus:ring-2 peer-focus:ring-primary-500/50 peer-focus:ring-offset-2 dark:peer-focus:ring-offset-gray-900 group"
    >
      <!-- Checkmark Icon -->
      <svg
        class="absolute h-4 w-4 text-white opacity-0 scale-0 transition-all duration-300 ease-out peer-checked:opacity-100 peer-checked:scale-100"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>

      <!-- Hover Glow Effect -->
      <div
        class="absolute inset-0 rounded-lg bg-gradient-to-br from-primary-400 to-secondary-400 opacity-0 blur-sm transition-opacity duration-300 group-hover:opacity-30"
      ></div>
    </label>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  checked: boolean;
  id?: string;
  disabled?: boolean;
  ariaLabel?: string;
  touchTarget?: boolean;
}>();

defineEmits<{
  change: [event: Event];
}>();

const id = computed(
  () => props.id || `checkbox-${Math.random().toString(36).substr(2, 9)}`
);
</script>

<script lang="ts">
export default {
  name: "CustomCheckbox",
};
</script>
