<template>
  <div ref="anchor" class="min-w-0">
    <label :id="labelId" :for="triggerId" class="mb-2 block text-sm font-medium text-black/70 dark:text-white/70">{{ label }}</label>
    <button
      :id="triggerId" ref="trigger" type="button" data-christmas-snow-bar="control"
      :aria-labelledby="labelId + ' ' + valueId" aria-haspopup="dialog" :aria-expanded="open"
      :aria-controls="open ? panelId : undefined"
      class="calendar-trigger flex h-12 w-full min-w-0 items-center gap-1.5 rounded-xl border bg-white px-2.5 text-left text-sm text-black outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-500/30 dark:bg-white/5 dark:text-white sm:gap-3 sm:px-3.5"
      :class="open ? 'border-primary-500 ring-2 ring-primary-500/15 dark:border-primary-400' : 'border-black/10 hover:border-primary-300 dark:border-white/10 dark:hover:border-primary-400/50'"
      @click="open ? close(true) : show()" @keydown.down.prevent="show()" @keydown.up.prevent="show()"
    >
      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" class="shrink-0 text-current opacity-60" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-5 5h.01m-4 0h.01m-4 0h.01"/></svg>
      <span :id="valueId" class="min-w-0 flex-1 truncate" :class="selected ? 'font-medium' : 'text-black/50 dark:text-white/50'">
        {{ selected ? displayDate.format(selected) : labels.placeholder }}
      </span>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" class="shrink-0 text-black/50 transition-transform dark:text-white/50" :class="{ 'rotate-180': open }" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>
    </button>

    <Teleport to="body">
      <Transition name="date-calendar">
        <div
          v-if="open" :id="panelId" ref="panel" class="date-calendar fixed z-[100000] overflow-hidden rounded-xl border border-black/10 bg-white text-black shadow-2xl shadow-black/10 dark:border-white/10 dark:bg-black dark:text-white dark:shadow-black/50"
          data-seasonal-dropdown data-calendar-panel :style="position" role="dialog" :aria-label="label"
          @keydown.esc.stop.prevent="close(true)"
        >
          <div ref="inner" class="calendar-inner">
            <div ref="toolbar" class="calendar-toolbar">
              <button type="button" class="calendar-nav" data-calendar-prev-year :aria-label="labels.previousYear" :title="labels.previousYear" :disabled="active.getFullYear() <= 1" @click="navigateMonths(-12)">«</button>
              <button type="button" class="calendar-nav" data-calendar-prev-month :aria-label="labels.previousMonth" :title="labels.previousMonth" :disabled="!monthAllowed(-1)" @click="navigateMonths(-1)">‹</button>
              <h3 :id="monthId" class="calendar-month" aria-live="polite">{{ monthLabel.format(active) }}</h3>
              <button type="button" class="calendar-nav" data-calendar-next-month :aria-label="labels.nextMonth" :title="labels.nextMonth" :disabled="!monthAllowed(1)" @click="navigateMonths(1)">›</button>
              <button type="button" class="calendar-nav" data-calendar-next-year :aria-label="labels.nextYear" :title="labels.nextYear" :disabled="active.getFullYear() >= 9999" @click="navigateMonths(12)">»</button>
            </div>

            <div ref="daysRegion" data-calendar-days role="grid" :aria-labelledby="monthId" class="calendar-days" @keydown="onGridKeydown">
              <div role="row" class="calendar-week">
                <span v-for="day in weekNames" :key="day.full" role="columnheader" :aria-label="day.full" :title="day.full" class="calendar-weekday">{{ day.short }}</span>
              </div>
              <div v-for="(week, index) in weeks" :key="index" role="row" class="calendar-week">
                <div v-for="day in week" :key="day.iso" role="gridcell" :aria-selected="day.iso === modelValue" class="min-w-0">
                  <button
                    type="button" class="calendar-day" :data-date="day.iso" :class="{ 'is-outside': !day.inMonth, 'is-today': day.iso === todayIso, 'is-selected': day.iso === modelValue }"
                    :aria-label="fullDate.format(day.date)" :aria-current="day.iso === todayIso ? 'date' : undefined"
                    :tabindex="day.iso === focusIso ? 0 : -1" :disabled="!validYear(day.date)" @click="choose(day.iso)"
                  >{{ day.date.getDate() }}</button>
                </div>
              </div>
            </div>

            <div ref="footer" class="calendar-footer">
              <button type="button" class="calendar-utility" data-calendar-clear :disabled="!modelValue" @click="choose('')">{{ labels.clear }}</button>
              <button type="button" class="calendar-utility" data-calendar-today @click="choose(todayIso)">{{ labels.today }}</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId } from 'vue'
import {
  addCalendarDays, addCalendarMonths, calendarDaysForMonth, calendarPopupPosition, calendarWeekOffset,
  createCalendarDate, formatIsoCalendarDay, parseIsoCalendarDay,
} from '../../utils/calendarDate'

const props = defineProps<{ modelValue: string; label: string; locale: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const id = useId() + '-date'
const triggerId = id + '-trigger'
const labelId = id + '-label'
const valueId = id + '-value'
const panelId = id + '-panel'
const monthId = id + '-month'
const anchor = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const inner = ref<HTMLElement | null>(null)
const toolbar = ref<HTMLElement | null>(null)
const daysRegion = ref<HTMLElement | null>(null)
const footer = ref<HTMLElement | null>(null)
const open = ref(false)
const todayIso = ref(formatIsoCalendarDay(new Date()))
const active = ref(parseIsoCalendarDay(props.modelValue) ?? new Date())
const position = ref<Record<string, string>>({})
let frame = 0

const strings = {
  en: { placeholder: 'Choose date', previousMonth: 'Previous month', nextMonth: 'Next month', previousYear: 'Previous year', nextYear: 'Next year', clear: 'Clear', today: 'Today' },
  vi: { placeholder: 'Chọn ngày', previousMonth: 'Tháng trước', nextMonth: 'Tháng sau', previousYear: 'Năm trước', nextYear: 'Năm sau', clear: 'Xóa ngày', today: 'Hôm nay' },
  ko: { placeholder: '날짜 선택', previousMonth: '이전 달', nextMonth: '다음 달', previousYear: '이전 해', nextYear: '다음 해', clear: '지우기', today: '오늘' },
  zh: { placeholder: '选择日期', previousMonth: '上个月', nextMonth: '下个月', previousYear: '上一年', nextYear: '下一年', clear: '清除日期', today: '今天' },
}
const language = computed(() => props.locale.split('-')[0] as keyof typeof strings)
const labels = computed(() => strings[language.value] ?? strings.en)
const firstDay = computed(() => ['en', 'ko'].includes(language.value) ? 0 : 1)
const selected = computed(() => parseIsoCalendarDay(props.modelValue))
const monthLabel = computed(() => new Intl.DateTimeFormat(props.locale, { month: 'long', year: 'numeric' }))
const fullDate = computed(() => new Intl.DateTimeFormat(props.locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }))
const displayDate = computed(() => new Intl.DateTimeFormat(props.locale, { year: 'numeric', month: '2-digit', day: '2-digit' }))
const weekNames = computed(() => {
  const short = new Intl.DateTimeFormat(props.locale, { weekday: 'short' })
  const full = new Intl.DateTimeFormat(props.locale, { weekday: 'long' })
  return Array.from({ length: 7 }, (_, i) => {
    const date = createCalendarDate(2024, 0, 7 + firstDay.value + i)
    return { short: short.format(date), full: full.format(date) }
  })
})
const weeks = computed(() => {
  const days = calendarDaysForMonth(active.value, firstDay.value).map(date => ({
    date, iso: formatIsoCalendarDay(date), inMonth: date.getMonth() === active.value.getMonth(),
  }))
  return Array.from({ length: 6 }, (_, row) => days.slice(row * 7, row * 7 + 7))
})
const focusIso = computed(() => formatIsoCalendarDay(active.value))

function validYear(date: Date) {
  return date.getFullYear() >= 1 && date.getFullYear() <= 9999
}
function monthAllowed(delta: number) {
  return validYear(addCalendarMonths(active.value, delta))
}
function focusActive() {
  const region = daysRegion.value
  const button = region?.querySelector<HTMLButtonElement>(`[data-date="${focusIso.value}"]`)
  if (!button || !region) return
  button.focus({ preventScroll: true })
  const day = button.getBoundingClientRect()
  const scrollport = region.getBoundingClientRect()
  if (day.top < scrollport.top) region.scrollTop -= scrollport.top - day.top
  else if (day.bottom > scrollport.bottom) region.scrollTop += day.bottom - scrollport.bottom
}
function calculatePosition() {
  if (!open.value || !trigger.value) return
  const viewport = window.visualViewport
  const refRect = trigger.value.getBoundingClientRect()
  const viewportTop = viewport?.offsetTop ?? 0
  const viewportHeight = viewport?.height ?? window.innerHeight
  if (refRect.bottom < viewportTop || refRect.top > viewportTop + viewportHeight) {
    close(false)
    return
  }
  // Measure the content, not the constrained panel. Include its border and
  // fractional pixels to avoid a spurious 1px scrollbar on roomy screens.
  const layout = inner.value && getComputedStyle(inner.value)
  const rowsHeight = daysRegion.value ? Array.from(daysRegion.value.children)
    .reduce((sum, row) => sum + row.getBoundingClientRect().height, 0) : 0
  const height = layout && toolbar.value && footer.value && rowsHeight
    ? Math.ceil(toolbar.value.getBoundingClientRect().height + rowsHeight
      + footer.value.getBoundingClientRect().height + parseFloat(layout.paddingTop)
      + parseFloat(layout.paddingBottom) + 2 * parseFloat(layout.rowGap)) + 3
    : 304
  const coords = calendarPopupPosition(refRect, {
    width: viewport?.width ?? window.innerWidth,
    height: viewport?.height ?? window.innerHeight,
    left: viewport?.offsetLeft,
    top: viewport?.offsetTop,
  }, height)
  const nextPosition = {
    left: `${coords.left}px`, top: `${coords.top}px`,
    width: `${coords.width}px`, height: `${coords.maxHeight}px`,
  }
  if (Object.entries(nextPosition).some(([key, value]) => position.value[key] !== value)) position.value = nextPosition
}
function queuePosition() {
  if (!frame) frame = window.requestAnimationFrame(() => { frame = 0; calculatePosition() })
}
function outside(event: Event) {
  const target = event.target
  if (target instanceof Node && !anchor.value?.contains(target) && !panel.value?.contains(target)) close(false)
}
function listen() {
  document.addEventListener('pointerdown', outside, true)
  document.addEventListener('focusin', outside, true)
  window.addEventListener('resize', queuePosition)
  window.addEventListener('scroll', queuePosition, { capture: true, passive: true })
  window.visualViewport?.addEventListener('resize', queuePosition)
  window.visualViewport?.addEventListener('scroll', queuePosition)
}
function unlisten() {
  document.removeEventListener('pointerdown', outside, true)
  document.removeEventListener('focusin', outside, true)
  window.removeEventListener('resize', queuePosition)
  window.removeEventListener('scroll', queuePosition, true)
  window.visualViewport?.removeEventListener('resize', queuePosition)
  window.visualViewport?.removeEventListener('scroll', queuePosition)
  if (frame) window.cancelAnimationFrame(frame)
  frame = 0
}
async function show() {
  if (open.value) return
  todayIso.value = formatIsoCalendarDay(new Date())
  active.value = selected.value ?? parseIsoCalendarDay(todayIso.value)!
  open.value = true
  calculatePosition()
  if (!open.value) return
  listen()
  await nextTick()
  if (!open.value) return
  calculatePosition()
  focusActive()
}
function close(restoreFocus: boolean) {
  if (!open.value) return
  open.value = false
  unlisten()
  if (restoreFocus) trigger.value?.focus({ preventScroll: true })
}
function choose(value: string) {
  emit('update:modelValue', value)
  close(true)
}
function navigateMonths(delta: number) {
  if (monthAllowed(delta)) active.value = addCalendarMonths(active.value, delta)
}
function onGridKeydown(event: KeyboardEvent) {
  const date = active.value
  const offset = calendarWeekOffset(date, firstDay.value)
  const actions: Record<string, () => Date> = {
    ArrowLeft: () => addCalendarDays(date, -1),
    ArrowRight: () => addCalendarDays(date, 1),
    ArrowUp: () => addCalendarDays(date, -7),
    ArrowDown: () => addCalendarDays(date, 7),
    Home: () => addCalendarDays(date, -offset),
    End: () => addCalendarDays(date, 6 - offset),
    PageUp: () => addCalendarMonths(date, event.shiftKey ? -12 : -1),
    PageDown: () => addCalendarMonths(date, event.shiftKey ? 12 : 1),
  }
  if (!actions[event.key]) return
  event.preventDefault()
  const next = actions[event.key]!()
  if (!validYear(next)) return
  active.value = next
  void nextTick(focusActive)
}
onBeforeUnmount(() => close(false))
</script>

<style scoped>
.date-calendar {
  --cal-accent: var(--seasonal-accent, var(--normal-focus, rgb(var(--app-primary-700))));
  --cal-border: color-mix(in srgb,var(--cal-accent) 23%,transparent);
  overscroll-behavior: contain;
  box-sizing: border-box;
}
.calendar-inner { height: 100%; box-sizing: border-box; display: flex; flex-direction: column; gap: .3rem; padding: .45rem .53rem .38rem; }
.calendar-toolbar {
  flex: none; display: grid; grid-template-columns: 1.65rem 1.65rem minmax(0,1fr) 1.65rem 1.65rem;
  gap: .15rem; align-items: center; padding-bottom: .3rem; border-bottom: 1px solid var(--cal-border);
}
.calendar-month { text-align: center; font-size: .86rem; line-height: 1.25; font-weight: 750; overflow-wrap: anywhere; }
.calendar-nav, .calendar-day, .calendar-utility {
  border-radius: .55rem; line-height: 1; font-weight: 650; transition: background-color .15s, color .15s;
}
.calendar-nav { min-height: 1.75rem; font-size: 1.08rem; }
.calendar-nav:disabled, .calendar-utility:disabled { opacity: .4; }
.calendar-nav:not(:disabled):hover, .calendar-day:not(:disabled):hover, .calendar-utility:not(:disabled):hover {
  background: color-mix(in srgb,var(--cal-accent) 14%,transparent);
}
.calendar-days {
  flex: 1 1 auto; min-height: 0; overflow-x: hidden; overflow-y: auto;
  overscroll-behavior: contain; scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb,var(--cal-accent) 32%,transparent) transparent;
}
.calendar-week { display: grid; grid-template-columns: repeat(7,minmax(0,1fr)); gap: .1rem; }
.calendar-weekday { @apply text-gray-600 dark:text-gray-300; padding: .28rem 0; text-align: center; font-size: .65rem; font-weight: 700; }
.calendar-day { display: block; width: 100%; height: 1.875rem; font-size: .8rem; font-variant-numeric: tabular-nums; }
.calendar-day.is-outside { @apply text-gray-500 dark:text-gray-400; }
.calendar-day.is-today { box-shadow: inset 0 0 0 1px var(--cal-accent); }
.calendar-day.is-selected {
  color: var(--normal-action-ink, white);
  background: var(--normal-accent-fill, color-mix(in srgb,var(--cal-accent) 70%,black));
}
.calendar-day.is-selected:hover:not(:disabled) {
  color: var(--normal-action-ink, white);
  background: var(--normal-accent-fill, color-mix(in srgb,var(--cal-accent) 60%,black));
}
.calendar-footer { flex: none; display: flex; justify-content: space-between; gap: .4rem; padding-top: .26rem; border-top: 1px solid var(--cal-border); }
.calendar-utility { min-height: 1.75rem; padding: .3rem .53rem; font-size: .75rem; }
.calendar-nav:focus-visible, .calendar-day:focus-visible, .calendar-utility:focus-visible {
  outline: 2px solid currentColor; outline-offset: -3px;
}
.date-calendar-enter-active, .date-calendar-leave-active { transition: opacity .15s ease, transform .15s ease; }
.date-calendar-enter-from, .date-calendar-leave-to { opacity: 0; transform: translateY(-3px); }
@media (prefers-reduced-motion: reduce) { .date-calendar, .date-calendar *, .calendar-trigger { transition: none !important; } }
</style>
