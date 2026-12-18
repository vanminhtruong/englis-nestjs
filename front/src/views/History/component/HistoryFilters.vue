<template>
  <div v-scroll-reveal data-hud-motion-controls class="flex flex-col md:flex-row gap-4 mb-6">
    <!-- Action Dropdown -->
    <div class="relative w-full md:w-64">
      <HudFilterToggle compact :expanded="showActionDropdown" :label="actionLabel" @toggle="showActionDropdown = !showActionDropdown" />

      <Transition name="history-filter-motion">
      <div
        v-show="showActionDropdown" :inert="!showActionDropdown"
        class="absolute z-10 w-full mt-2 bg-white dark:bg-black border border-black/10 dark:border-white/10 rounded-xl shadow-lg max-h-60 overflow-y-auto scrollbar-custom"
      >
        <button
          type="button"
          class="w-full px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm text-black dark:text-white"
          :class="{ 'bg-primary-50 dark:bg-primary-900/20': modelValue.action === 'all' }"
          @click="selectAction('all')"
        >
          All Actions
        </button>
        <div class="px-4 pt-2 pb-1 text-xs uppercase tracking-wide text-black/50 dark:text-white/50">Vocabulary</div>
        <button
          type="button"
          class="w-full px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm"
          :class="{ 'bg-primary-50 dark:bg-primary-900/20': modelValue.action === 'vocabulary_created' }"
          @click="selectAction('vocabulary_created')"
        >
          Created
        </button>
        <button
          type="button"
          class="w-full px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm"
          :class="{ 'bg-primary-50 dark:bg-primary-900/20': modelValue.action === 'vocabulary_updated' }"
          @click="selectAction('vocabulary_updated')"
        >
          Updated
        </button>
        <button
          type="button"
          class="w-full px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm"
          :class="{ 'bg-primary-50 dark:bg-primary-900/20': modelValue.action === 'vocabulary_deleted' }"
          @click="selectAction('vocabulary_deleted')"
        >
          Deleted
        </button>
        <div class="px-4 pt-2 pb-1 text-xs uppercase tracking-wide text-black/50 dark:text-white/50">Practice</div>
        <button
          type="button"
          class="w-full px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm"
          :class="{ 'bg-primary-50 dark:bg-primary-900/20': modelValue.action === 'practice_flashcard' }"
          @click="selectAction('practice_flashcard')"
        >
          Flashcard
        </button>
        <button
          type="button"
          class="w-full px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm"
          :class="{ 'bg-primary-50 dark:bg-primary-900/20': modelValue.action === 'practice_multiple_choice' }"
          @click="selectAction('practice_multiple_choice')"
        >
          {{ t('history.practiceTypes.multiple_choice') }}
        </button>
        <button
          type="button"
          class="w-full px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm"
          :class="{ 'bg-primary-50 dark:bg-primary-900/20': modelValue.action === 'practice_typing' }"
          @click="selectAction('practice_typing')"
        >
          Typing
        </button>
        <button
          type="button"
          class="w-full px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm"
          :class="{ 'bg-primary-50 dark:bg-primary-900/20': modelValue.action === 'practice_listening' }"
          @click="selectAction('practice_listening')"
        >
          Listening
        </button>
        <button
          type="button"
          class="w-full px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm"
          :class="{ 'bg-primary-50 dark:bg-primary-900/20': modelValue.action === 'practice_pronunciation' }"
          @click="selectAction('practice_pronunciation')"
        >
          {{ t('history.practiceTypes.pronunciation') }}
        </button>
      </div>
      </Transition>
    </div>

    <!-- Date Range Dropdown -->
    <div class="relative w-full md:w-56">
      <HudFilterToggle compact :expanded="showDateDropdown" :label="dateLabel" @toggle="showDateDropdown = !showDateDropdown" />

      <Transition name="history-filter-motion">
      <div
        v-show="showDateDropdown" :inert="!showDateDropdown"
        class="absolute z-10 w-full mt-2 bg-white dark:bg-black border border-black/10 dark:border-white/10 rounded-xl shadow-lg max-h-60 overflow-y-auto scrollbar-custom"
      >
        <button
          type="button"
          class="w-full px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm"
          :class="{ 'bg-primary-50 dark:bg-primary-900/20': modelValue.dateRange === 'all' }"
          @click="selectDate('all')"
        >
          {{ t('history.filter.all') }}
        </button>
        <button
          type="button"
          class="w-full px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm"
          :class="{ 'bg-primary-50 dark:bg-primary-900/20': modelValue.dateRange === 'today' }"
          @click="selectDate('today')"
        >
          {{ t('history.filter.today') }}
        </button>
        <button
          type="button"
          class="w-full px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm"
          :class="{ 'bg-primary-50 dark:bg-primary-900/20': modelValue.dateRange === 'week' }"
          @click="selectDate('week')"
        >
          {{ t('history.filter.week') }}
        </button>
        <button
          type="button"
          class="w-full px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm"
          :class="{ 'bg-primary-50 dark:bg-primary-900/20': modelValue.dateRange === 'month' }"
          @click="selectDate('month')"
        >
          {{ t('history.filter.month') }}
        </button>
      </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .history-filter-motion-enter-active, .history-filter-motion-leave-active {
    transition: opacity 150ms ease, transform 170ms cubic-bezier(.22,.61,.36,1);
  }
  .history-filter-motion-enter-from, .history-filter-motion-leave-to {
    opacity: 0;
    transform: translate3d(0,-8px,0);
  }
}
</style>

<script setup lang="ts">
import HudFilterToggle from '../../../components/common/HudFilterToggle.vue'
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { HistoryFilter } from '../interface'

const props = defineProps<{
  modelValue: HistoryFilter
}>()

const emit = defineEmits<{
  'update:modelValue': [value: HistoryFilter]
}>()

const { t } = useI18n()

const showActionDropdown = ref(false)
const showDateDropdown = ref(false)

const actionLabel = computed(() => {
  switch (props.modelValue.action) {
    case 'vocabulary_created': return 'Created'
    case 'vocabulary_updated': return 'Updated'
    case 'vocabulary_deleted': return 'Deleted'
    case 'practice_flashcard': return 'Flashcard'
    case 'practice_multiple_choice': return t('history.practiceTypes.multiple_choice')
    case 'practice_typing': return 'Typing'
    case 'practice_listening': return 'Listening'
    case 'practice_pronunciation': return t('history.practiceTypes.pronunciation')
    default: return 'All Actions'
  }
})

const dateLabel = computed(() => {
  switch (props.modelValue.dateRange) {
    case 'today': return t('history.filter.today')
    case 'week': return t('history.filter.week')
    case 'month': return t('history.filter.month')
    default: return t('history.filter.all')
  }
})

function selectAction(value: any) {
  emit('update:modelValue', { ...props.modelValue, action: value })
  showActionDropdown.value = false
}

function selectDate(value: any) {
  emit('update:modelValue', { ...props.modelValue, dateRange: value })
  showDateDropdown.value = false
}
</script>

<script lang="ts">
export default {
  name: 'HistoryFilters'
}
</script>
