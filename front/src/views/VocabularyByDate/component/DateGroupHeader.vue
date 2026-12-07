<template>
  <div class="date-group-header" :class="{ 'relative z-50': isEditing }">
    <div
      data-christmas-snow-bar="inset"
      class="date-group-header-surface relative grid w-full items-center"
      :class="{
        'date-group-header-expanded': isExpanded,
        'bg-primary-50/70 dark:bg-primary-500/10': !hasBackground && isExpanded,
        'bg-black/30': hasBackground,
      }"
      @click.self="emit('toggle')"
    >
      <button
        data-date-group-toggle
        type="button"
        class="date-group-heading flex min-w-0 items-center gap-2 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-primary-500 sm:gap-3"
        :aria-expanded="isExpanded"
        :aria-label="t(isExpanded ? 'vocabularyByDate.groupHeader.collapse' : 'vocabularyByDate.groupHeader.expand', { date: formattedDate })"
        @click="emit('toggle')"
      >
        <div class="calendar-card" aria-hidden="true">
          <div class="calendar-header">
            <span class="calendar-month">{{ monthLabel }}</span>
          </div>
          <div class="calendar-body">
            <span class="calendar-day">{{ dayNumber }}</span>
          </div>
          <div class="calendar-fold"></div>
        </div>
        <span class="min-w-0">
          <span class="block break-words text-sm font-bold leading-tight sm:text-base" :class="hasBackground ? 'text-white drop-shadow-sm' : 'text-black dark:text-white'">
            <span class="sm:hidden">{{ compactDate }}</span>
            <span class="hidden sm:inline">{{ formattedDate }}</span>
          </span>
          <span class="mt-1 block text-xs font-medium tabular-nums" :class="hasBackground ? 'text-white/90' : 'text-black/60 dark:text-white/70'">
            {{ count }} {{ wordsCountText }}
          </span>
        </span>
      </button>

      <div class="date-group-actions flex items-center gap-1.5 sm:gap-2">
        <DateGroupProgressRing
          v-if="progress"
          :progress="progress"
          class="date-group-header-ring"
          :class="hasBackground ? 'bg-white/90 dark:bg-zinc-900/90' : ''"
        />
        <button
          data-date-group-background
          type="button"
          class="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-primary-500 sm:h-10 sm:w-10"
          :class="hasBackground ? 'border-white/20 bg-black/35 text-white hover:bg-black/55' : 'border-black/10 bg-white/70 text-black/70 hover:border-primary-300 hover:bg-primary-50 dark:border-white/15 dark:bg-white/5 dark:text-white/75 dark:hover:bg-primary-500/20'"
          :aria-label="t(hasBackground ? 'vocabularyByDate.groupHeader.changeBackground' : 'vocabularyByDate.groupHeader.chooseBackground')"
          :title="t(hasBackground ? 'vocabularyByDate.groupHeader.changeBackground' : 'vocabularyByDate.groupHeader.chooseBackground')"
          :aria-expanded="backgroundPickerOpen"
          @click="emit('toggle-background')"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <path d="m3 16 5-5a2 2 0 0 1 3 0l3 3 2-2a2 2 0 0 1 3 0l2 2" />
            <circle cx="15.5" cy="8" r="1" />
          </svg>
          <span v-if="hasBackground" class="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-secondary-300 ring-1 ring-black/30" aria-hidden="true" />
        </button>
        <button
          type="button"
          data-date-group-chevron
          class="grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-primary-500 sm:h-10 sm:w-10"
          :class="hasBackground ? 'bg-black/35 text-white hover:bg-black/55' : 'bg-black/5 text-black/70 hover:bg-primary-100 hover:text-primary-800 dark:bg-white/10 dark:text-white/75 dark:hover:bg-primary-500/20 dark:hover:text-primary-200'"
          :aria-label="t(isExpanded ? 'vocabularyByDate.groupHeader.collapse' : 'vocabularyByDate.groupHeader.expand', { date: formattedDate })"
          :aria-expanded="isExpanded"
          @click="emit('toggle')"
        >
          <svg class="h-4 w-4 transition-transform motion-reduce:transition-none" :class="{ 'rotate-180': isExpanded }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>

      <button
        v-if="!isEditing"
        ref="editButton"
        data-date-group-topic
        type="button"
        class="date-group-topic flex min-h-[34px] w-fit min-w-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary-500"
        :class="hasBackground ? 'border-white/20 bg-black/40 text-white hover:bg-black/60' : 'border-black/10 bg-white/70 text-black/70 hover:border-primary-300 hover:text-primary-800 dark:border-white/15 dark:bg-zinc-900/70 dark:text-white/75 dark:hover:text-primary-200'"
        :aria-label="t(topic ? 'vocabularyByDate.groupHeader.editTopic' : 'vocabularyByDate.groupHeader.addTopic')"
        :title="topic || t('vocabularyByDate.groupHeader.addTopic')"
        @click="startEditing"
      >
        <component v-if="icon" :is="getIconComponent(icon)" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span v-if="topic && color && color !== '#000000'" class="h-2 w-2 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/20" :style="{ backgroundColor: color }" aria-hidden="true" />
        <span class="min-w-0 truncate">{{ topic || t('vocabularyByDate.groupHeader.addTopic') }}</span>
        <svg class="h-3.5 w-3.5 shrink-0 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path v-if="topic" d="m15 6 3 3M4 20l4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11L4 20Z" />
          <path v-else d="M12 5v14M5 12h14" />
        </svg>
      </button>

      <form
        v-else
        class="date-group-editor grid items-center rounded-xl border border-primary-200 bg-white px-2 py-1.5 text-black dark:border-primary-400/30 dark:bg-zinc-900 dark:text-white"
        @submit.prevent="saveTopic"
        @keydown.esc.prevent="closeEditor"
      >
        <IconSelector v-model="editIcon" class="date-group-editor-icon" :color="editColor" />
        <label class="date-group-editor-color relative grid h-8 w-8 place-items-center rounded-full border border-black/10 dark:border-white/20">
          <span class="h-4 w-4 rounded-full ring-1 ring-black/15 dark:ring-white/35" :style="{ backgroundColor: editColor }" aria-hidden="true" />
          <input v-model="editColor" type="color" class="absolute inset-0 h-full w-full cursor-pointer opacity-0" :aria-label="t('vocabularyByDate.groupHeader.color')" />
        </label>
        <input
          ref="inputRef"
          v-model="editValue"
          type="text"
          class="date-group-topic-input h-[34px] min-w-0 rounded-lg border border-black/10 bg-black/5 px-2 text-sm outline-none focus:border-primary-500 dark:border-white/15 dark:bg-white/5"
          :aria-label="t('vocabularyByDate.groupHeader.topic')"
          :placeholder="t('vocabularyByDate.groupHeader.topic')"
        />
        <div class="date-group-editor-actions flex items-center gap-1">
          <button type="submit" class="grid h-8 w-8 place-items-center rounded-lg bg-primary-700 text-white hover:bg-primary-800 dark:bg-primary-300 dark:text-black dark:hover:bg-primary-200" :aria-label="t('vocabularyByDate.groupHeader.save')" :title="t('vocabularyByDate.groupHeader.save')">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m5 12 4 4L19 6" />
            </svg>
          </button>
          <button type="button" class="grid h-8 w-8 place-items-center rounded-lg bg-black/5 text-black/70 hover:bg-black/10 dark:bg-white/10 dark:text-white/75 dark:hover:bg-white/20" :aria-label="t('vocabularyByDate.cancel')" :title="t('vocabularyByDate.cancel')" @click="closeEditor">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { getIconComponent } from '../../../utils/iconRenderer';
import DateGroupProgressRing from './DateGroupProgressRing.vue';
import type { DateGroupProgress } from '../interface/vocabulary-by-date.interface';

const IconSelector = defineAsyncComponent(() => import('./IconSelector.vue'));
const { t, locale } = useI18n();
const props = defineProps<{
  date: string;
  formattedDate: string;
  count: number;
  progress?: DateGroupProgress;
  wordsCountText: string;
  isExpanded: boolean;
  topic?: string;
  icon?: string;
  color?: string;
  hasBackground?: boolean;
  backgroundPickerOpen: boolean;
}>();

const emit = defineEmits<{
  toggle: [];
  'toggle-background': [];
  'update-topic': [topic: string, icon?: string, color?: string];
  'editing-change': [isEditing: boolean];
}>();

const dayNumber = computed(() => Number(props.date.slice(8, 10)));
const compactDate = computed(() => Intl.DateTimeFormat(locale.value, {
  dateStyle: 'medium', timeZone: 'UTC',
}).format(new Date(props.date)));
const monthLabel = computed(() => locale.value.startsWith('vi')
  ? 'T' + Number(props.date.slice(5, 7))
  : Intl.DateTimeFormat(locale.value, { month: 'short', timeZone: 'UTC' }).format(new Date(props.date)));
const isEditing = ref(false);
const editValue = ref('');
const editIcon = ref('');
const editColor = ref('#000000');
const inputRef = ref<HTMLInputElement>();
const editButton = ref<HTMLButtonElement>();

async function startEditing() {
  editValue.value = props.topic || '';
  editIcon.value = props.icon || '';
  editColor.value = /^#[0-9a-f]{6}$/i.test(props.color ?? '') ? props.color! : '#000000';
  isEditing.value = true;
  emit('editing-change', true);
  await nextTick();
  inputRef.value?.focus({ preventScroll: true });
}

async function closeEditor() {
  isEditing.value = false;
  emit('editing-change', false);
  await nextTick();
  editButton.value?.focus();
}

function saveTopic() {
  const topic = editValue.value.trim();
  if (topic !== (props.topic || '') || editIcon.value !== (props.icon || '') || editColor.value !== (props.color || '#000000')) {
    emit('update-topic', topic, editIcon.value, editColor.value);
  }
  void closeEditor();
}
</script>

<style>
.date-group-header {
  --date-group-inline-padding: 14px;
  --date-group-block-padding: 14px;
}
.date-group-header-surface {
  min-height: 78px;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas: "topic topic" "date actions";
  gap: 10px 8px;
  padding: var(--date-group-block-padding) var(--date-group-inline-padding);
}
.date-group-heading { grid-area: date; }
.date-group-actions {
  grid-area: actions;
  justify-self: end;
}
.date-group-topic {
  grid-area: topic;
  justify-self: center;
  max-width: min(100%, 26rem);
}
.date-group-editor {
  grid-area: topic;
  justify-self: center;
  width: min(100%, 280px);
  min-width: 0;
  grid-template-columns: auto auto minmax(0, 1fr) auto;
  grid-template-areas: "icon color input buttons";
  gap: 6px;
}
.date-group-editor-icon { grid-area: icon; }
.date-group-editor-color { grid-area: color; }
.date-group-editor-color:focus-within { outline: 2px solid currentColor; outline-offset: 2px; }
.date-group-editor-actions { grid-area: buttons; justify-self: end; }
.date-group-topic-input {
  grid-area: input;
  width: 100%;
  max-width: 170px;
  justify-self: center;
}
@media (max-width: 359px) {
  .date-group-editor {
    width: min(100%, 206px);
    grid-template-areas: "input input input input" "icon color . buttons";
  }
}
@media (min-width: 640px) {
  .date-group-editor { width: min(100%, 310px); }
  .date-group-header {
    --date-group-inline-padding: 20px;
    --date-group-block-padding: 16px;
  }
}
@media (min-width: 768px) {
  .date-group-header-surface {
    /* Equal side tracks keep the topic on the actual centerline. */
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
    grid-template-areas: "date topic actions";
    column-gap: 16px;
  }
  .date-group-header:has(.date-group-editor) .date-group-header-surface {
    grid-template-columns: minmax(0, 1fr) minmax(0, 310px) minmax(0, 1fr);
  }
}
@media (min-width: 1024px) {
  .date-group-header {
    --date-group-inline-padding: 24px;
    --date-group-block-padding: 18px;
  }
}
/* The active outline belongs to the complete bar, not its date button. */
body[data-seasonal-event] .seasonal-content .date-group-header [data-date-group-toggle][aria-expanded='true']:not(:focus-visible) {
  outline: none;
}
body[data-seasonal-tone] .date-group-header .date-group-header-expanded {
  box-shadow: inset 0 -1px color-mix(in srgb, var(--seasonal-accent) 26%, transparent);
}
body[data-seasonal-tone] .date-group-header :is([data-date-group-chevron], [data-date-group-background]):hover {
  border-color: color-mix(in srgb, var(--seasonal-accent) 35%, transparent);
  color: var(--seasonal-ink);
  background-color: color-mix(in srgb, var(--seasonal-accent) var(--seasonal-wash), transparent);
}

</style>

<style scoped>
/* Calendar Card Styles */
.calendar-card {
  position: relative;
  width: 48px;
  height: 48px;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.15), 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.calendar-card:hover {
  transform: translateY(-2px) scale(1.02);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2), 0 4px 8px rgba(0, 0, 0, 0.15);
}

.calendar-header {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  padding: 3px 0 2px 0;
  text-align: center;
  position: relative;
  flex-shrink: 0;
}

.calendar-header::after {
  content: "";
  position: absolute;
  left: 6px;
  right: 6px;
  top: 1px;
  height: 2px;
  background: rgba(0, 0, 0, 0.1);
  border-radius: 1px;
}

.calendar-month {
  font-size: 9px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: rgba(255, 255, 255, 0.95);
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.2);
}

.calendar-body {
  background: linear-gradient(180deg, #ffffff 0%, #f8f9fa 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  position: relative;
  min-height: 0;
}

.calendar-body::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(0, 0, 0, 0.05),
    transparent
  );
}

.calendar-day {
  font-size: 20px;
  font-weight: 800;
  color: #1f2937;
  line-height: 1;
  font-family: "Segoe UI", system-ui, sans-serif;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.5);
}

.calendar-fold {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 8px;
  height: 8px;
  background: linear-gradient(135deg, transparent 50%, rgba(0, 0, 0, 0.08) 50%);
  pointer-events: none;
}

/* Dark mode calendar */
:root.dark .calendar-body,
html.dark .calendar-body {
  background: linear-gradient(180deg, #1f2937 0%, #111827 100%);
}

:root.dark .calendar-day,
html.dark .calendar-day {
  color: #f3f4f6;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}

:root.dark .calendar-fold,
html.dark .calendar-fold {
  background: linear-gradient(
    135deg,
    transparent 50%,
    rgba(255, 255, 255, 0.05) 50%
  );
}
</style>
