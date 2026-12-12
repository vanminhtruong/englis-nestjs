<template>
  <div
    class="flex items-center justify-center"
    :class="compact ? 'py-6' : 'py-12 sm:py-24'"
    role="status"
    :aria-label="loadingLabel"
  >
    <div
      v-if="showNormal"
      class="normal-loader"
      :class="{ 'normal-loader--compact': compact }"
    >
      <div class="normal-loader__emblem" aria-hidden="true">
        <div class="normal-loader__orbit"></div>
        <div class="normal-loader__medallion">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 6.5C9.5 4.6 6.1 4.1 3.5 5.1v13.1c3-1 6-.5 8.5 1.3 2.5-1.8 5.5-2.3 8.5-1.3V5.1c-2.6-1-6-.5-8.5 1.4Z" />
            <path d="M12 6.5v13M6.5 9.5c1 .1 2 .4 2.8.9m-2.8 3c1 .1 2 .4 2.8.9m5.4-3.9c.8-.5 1.8-.8 2.8-.9m-2.8 4.8c.8-.5 1.8-.8 2.8-.9" />
          </svg>
        </div>
      </div>
      <span v-if="loadingLabel" class="normal-loader__label">{{ loadingLabel }}</span>
    </div>
    <div v-else class="relative">
      <SeasonalSpinner
        class="border-primary-200 border-t-primary-600 rounded-full motion-safe:animate-spin"
        :class="compact ? 'w-9 h-9 border-2' : 'w-16 h-16 border-4'"
      />
      <div
        class="absolute inset-0 flex items-center justify-center font-bold text-xs text-primary-600"
      >
        {{ text }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { useI18n } from 'vue-i18n'
import { seasonalActiveEventKey, seasonalLoadingPendingKey } from '../composables/useSeasonalCalendar'
import SeasonalSpinner from './common/SeasonalSpinner.vue'

interface Props {
  text?: string;
  compact?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  text: "...",
});

const { t } = useI18n()
const activeEvent = inject(seasonalActiveEventKey, undefined)
const themePending = inject(seasonalLoadingPendingKey, undefined)
const showNormal = computed(() => !activeEvent?.value && !themePending?.value)
const loadingLabel = computed(() => props.text === '...' ? t('common.loading') : props.text)
</script>

<style scoped>
.normal-loader {
  --loader-size: 4.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: .85rem;
  min-width: 0;
  max-width: 100%;
  @apply text-primary-600 dark:text-primary-300;
}

.normal-loader--compact {
  --loader-size: 2.5rem;
  gap: .45rem;
}

.normal-loader__emblem {
  position: relative;
  display: grid;
  place-items: center;
  width: var(--loader-size);
  height: var(--loader-size);
  flex: none;
  color: var(--normal-focus, currentColor);
  border: 1px solid var(--normal-line, currentColor);
  border-radius: 50%;
}

.normal-loader__orbit {
  position: absolute;
  inset: -1px;
  border: 2px solid transparent;
  border-top-color: currentColor;
  border-right-color: currentColor;
  border-radius: 50%;
  animation: normal-loader-orbit 1.1s cubic-bezier(.55, .2, .35, .85) infinite;
}

.normal-loader__medallion {
  display: grid;
  place-items: center;
  width: 73%;
  height: 73%;
  border: 1px solid var(--normal-line-strong, currentColor);
  border-radius: 50%;
  background: var(--normal-panel, transparent);
  box-shadow: var(--normal-shadow, none);
}

.normal-loader__medallion svg {
  display: block;
  width: 54%;
  height: 54%;
}

.normal-loader__label {
  max-width: 100%;
  color: var(--normal-muted, currentColor);
  font-size: .8125rem;
  font-weight: 600;
  line-height: 1.5;
  text-align: center;
  overflow-wrap: anywhere;
}

.normal-loader--compact .normal-loader__label {
  font-size: .75rem;
}

@keyframes normal-loader-orbit {
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  .normal-loader__orbit { animation: none; }
}
</style>
