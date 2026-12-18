<template>
  <main data-testid="vocabulary-audit" class="min-h-screen bg-white px-3 py-5 text-gray-900 dark:bg-black dark:text-gray-100 sm:p-6 md:p-8">
    <div class="mx-auto w-full max-w-5xl">
      <header class="audit-hero audit-surface" data-seasonal-card>
        <div class="audit-brand">
          <span class="audit-emblem" aria-hidden="true"><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5v5h5M4.4 10a8.5 8.5 0 1 1 .4 5M12 8v5l3 2"/></svg></span>
          <div class="min-w-0">
            <h1>{{ t('audit.title') }}</h1>
            <p>{{ t('audit.description') }}</p>
          </div>
        </div>
        <RouterLink class="audit-secondary" :to="{ name: 'history' }">
          <span aria-hidden="true">←</span> {{ t('audit.allHistory') }}
        </RouterLink>
      </header>

      <section class="audit-surface audit-filters" data-seasonal-card>
        <header ref="filterHeader" class="audit-filter-header">
          <div class="audit-filter-title">
            <span class="audit-filter-icon" aria-hidden="true">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M7 12h10m-7 5h4" /></svg>
            </span>
            <div class="min-w-0">
              <h2 :id="filterTitleId">{{ t('audit.filterTitle') }}</h2>
              <p role="status" data-testid="vocabulary-audit-chip-count" :data-count="chips.length">
                {{ chips.length ? t('audit.filterCount', { count: chips.length }) : t('audit.filterNone') }}
              </p>
            </div>
          </div>
          <div class="audit-filter-header-actions">
            <span v-if="draftDirty" class="audit-filter-draft" data-testid="vocabulary-audit-draft">{{ t('audit.filterDraft') }}</span>
            <HudFilterToggle compact :expanded="filtersExpanded" :controls="filterRegionId" :count="chips.length"
              :label="t(filtersExpanded ? 'audit.filterCollapse' : 'audit.filterExpand')"
              data-testid="vocabulary-audit-filter-toggle" @toggle="toggleFilters"
            />
          </div>
        </header>

        <ul v-if="chips.length" class="audit-applied" :aria-label="t('audit.filterTitle')">
          <li v-for="chip in chips" :key="chip.kind" class="min-w-0 max-w-full">
            <button type="button" class="audit-chip" data-testid="vocabulary-audit-chip" :data-filter="chip.kind" :disabled="bulkDeleting"
              :aria-label="t('audit.removeFilter', { filter: chip.text })" :title="chip.text" @click="clearChip(chip.kind)"
            >
              <span class="min-w-0 truncate">{{ chip.text }}</span>
              <span aria-hidden="true" class="shrink-0">×</span>
            </button>
          </li>
          <li v-if="!filtersExpanded">
            <button type="button" class="audit-chip-reset" :disabled="bulkDeleting" data-testid="vocabulary-audit-filter-reset" @click="resetFilters">{{ t('audit.reset') }}</button>
          </li>
        </ul>

        <HudDisclosure :open="filtersExpanded" :id="filterRegionId" :labelledby="filterTitleId"
          ref="filterRegion" data-testid="vocabulary-audit-filter-region" :aria-hidden="!filtersExpanded || undefined">
          <form v-if="filterFormMounted" class="audit-filter-form" :class="{ 'audit-filter-form--open': filtersExpanded }"
            @submit.prevent="applyFilters">
        <div class="audit-filter-grid">
          <label>{{ t('audit.search') }}
            <input v-model="draft.search" type="search" maxlength="120" data-testid="vocabulary-audit-search" />
          </label>
          <ModalSelect
            data-testid="vocabulary-audit-action"
            :model-value="draft.action"
            :options="actionOptions"
            :label="t('audit.action')"
            :placeholder="t('audit.allActions')"
            @update:model-value="setAction"
          />
          <CalendarDatePicker v-model="draft.from" :label="t('audit.from')" :locale="locale" data-testid="vocabulary-audit-from" />
          <CalendarDatePicker v-model="draft.to" :label="t('audit.to')" :locale="locale" data-testid="vocabulary-audit-to" />
        </div>
        <p v-if="validation && draft.from && draft.to && draft.from > draft.to" role="alert" class="audit-validation">{{ t('audit.invalidDate') }}</p>
        <div class="audit-filter-buttons">
          <button type="button" class="audit-secondary" :disabled="bulkDeleting" data-testid="vocabulary-audit-reset" @click="resetFilters">{{ t('audit.reset') }}</button>
          <button type="submit" class="audit-primary" data-normal-role="action" :disabled="bulkDeleting" data-testid="vocabulary-audit-apply">{{ t('audit.apply') }}</button>
        </div>
          </form>
        </HudDisclosure>
      </section>

      <div ref="selectionToolbar" class="mt-4">
        <BulkActionBar
          inline test-id-prefix="vocabulary-audit" :selection-mode="selectionMode"
          :selected-count="selectedIds.size" :is-all-selected="allPageSelected"
          :is-deleting="bulkDeleting" :disabled="loading"
          :select-page-disabled="!entries.length" :delete-all-disabled="!canDeleteAll"
          :labels="bulkLabels" @enter-selection="startSelection" @exit-selection="finishSelection(true)"
          @toggle-select-all="togglePageSelection" @clear-selection="clearSelection"
          @delete-selected="requestDeletion('selected')" @delete-all="requestDeletion('all')"
        />
      </div>

      <section ref="resultSection" tabindex="-1" class="audit-results" :aria-label="t('audit.title')" :aria-busy="loading">
        <div v-if="failed" class="audit-surface audit-message" role="alert" data-testid="vocabulary-audit-error">
          <p>{{ t('audit.loadError') }}</p><button type="button" class="audit-secondary" :disabled="bulkDeleting" data-testid="vocabulary-audit-retry" @click="retryFilters">{{ t('audit.retry') }}</button>
        </div>
        <AppLoading v-if="loading" />
        <div v-else-if="!failed && !entries.length" class="audit-surface audit-message" role="status" data-testid="vocabulary-audit-empty">
          <h2>{{ t('audit.empty') }}</h2><p>{{ t(isFiltered ? 'audit.filteredHint' : 'audit.emptyHint') }}</p>
        </div>
        <template v-else-if="entries.length">
          <div class="audit-results-meta">
            <p role="status">{{ t('audit.total', { count: meta.total }) }}</p>
            <p>{{ t('audit.localTime') }}<template v-if="timeZone"> · {{ timeZone }}</template></p>
          </div>
          <section v-for="[day, records] in groups" :key="day ?? '_'" class="audit-group">
            <h2><time v-if="day" :datetime="day">{{ formatDate(records[0]?.createdAt) }}</time><span v-else>{{ t('audit.unknownTime') }}</span></h2>
            <ol class="audit-timeline">
              <li v-for="record in records" :key="record.id" class="audit-row" :data-action="record.action"
                :data-audit-id="record.id" :data-selected="selectedIds.has(record.id)" :data-audit-action="record.action" data-testid="vocabulary-audit-entry">
                <span class="audit-marker" aria-hidden="true">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path :d="actionIcon[record.action]" />
                  </svg>
                </span>
                <article v-scroll-reveal data-seasonal-card class="audit-item audit-surface">
                  <div class="audit-item-top">
                    <span class="audit-action">{{ t(actionLabel[record.action]) }}</span>
                    <span class="audit-row-tail">
                      <time v-if="formatClock(record.createdAt)" :datetime="record.createdAt" data-testid="vocabulary-audit-time">{{ formatShortDate(record.createdAt) }} · {{ formatClock(record.createdAt) }}</time>
                      <span v-else>{{ t('audit.unknownTime') }}</span>
                      <CustomCheckbox v-if="selectionMode" touch-target class="audit-select-row" data-testid="vocabulary-audit-select-row"
                        :aria-label="record.word ? t('audit.selectNamed', { word: record.word }) : t('audit.selectRow')"
                        :checked="selectedIds.has(record.id)" :disabled="bulkDeleting"
                        @change="toggleRowSelection(record.id, ($event.target as HTMLInputElement).checked)"
                      />
                    </span>
                  </div>
                  <p class="audit-sentence">{{ sentence(record) }}</p>
                  <p v-if="record.meaning" class="audit-meaning">{{ record.meaning }}</p>
                  <details v-if="record.changes.length" class="audit-details" data-testid="vocabulary-audit-details" @toggle="setDetailsOpen(record.id, $event)">
                    <summary>
                      {{ t('audit.details') }}
                      <svg data-testid="vocabulary-audit-detail-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="audit-detail-chevron"><path d="m6 9 6 6 6-6" /></svg>
                    </summary>
                    <dl class="audit-change-list">
                      <div v-for="change in record.changes" :key="change.field">
                        <dt>{{ fieldLabel(change.field) }}</dt>
                        <dd>
                          <div v-if="record.action !== 'vocabulary_created'">
                            <small>{{ t('audit.before') }}</small>
                            <template v-if="change.field === 'image'">
                              <AuditImageThumbnail v-if="openDetails.has(record.id)"
                                :history-id="record.id" side="before" :value="change.before" :preview="change.imagePreview?.before"
                                :alt="t('audit.imageBefore')" :zoom-label="t('audit.imageZoom', { image: t('audit.imageBefore') })"
                                :loading-label="t('audit.imageLoading')" :none-label="t('audit.imageNone')" :unavailable-label="t('audit.imageUnavailable')"
                              />
                            </template>
                            <span v-else>{{ displayValue(change.field, change.before) }}</span>
                          </div>
                          <div v-if="record.action !== 'vocabulary_deleted'">
                            <small>{{ t('audit.after') }}</small>
                            <template v-if="change.field === 'image'">
                              <AuditImageThumbnail v-if="openDetails.has(record.id)"
                                :history-id="record.id" side="after" :value="change.after" :preview="change.imagePreview?.after"
                                :alt="t('audit.imageAfter')" :zoom-label="t('audit.imageZoom', { image: t('audit.imageAfter') })"
                                :loading-label="t('audit.imageLoading')" :none-label="t('audit.imageNone')" :unavailable-label="t('audit.imageUnavailable')"
                              />
                            </template>
                            <span v-else>{{ displayValue(change.field, change.after, change.before) }}</span>
                          </div>
                        </dd>
                      </div>
                    </dl>
                  </details>
                </article>
              </li>
            </ol>
          </section>
          <Pagination
            v-if="meta.pageCount > 1"
            data-testid="vocabulary-audit-pagination"
            :page="meta.page"
            :page-count="meta.pageCount"
            :label="t('audit.title')"
            :previous-label="t('audit.previous')"
            :next-label="t('audit.next')"
            @update:page="changePage"
          />
        </template>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppLoading from '../../components/common/AppLoading.vue'
import BulkActionBar from '../../components/common/BulkActionBar.vue'
import CustomCheckbox from '../../components/CustomCheckbox.vue'
import { useToast } from '../../composables/useToast'
import { useAuthStore } from '../../stores/auth.store'
import Pagination from '../../components/Pagination.vue'
import ModalSelect from '../../components/common/ModalSelect.vue'
import CalendarDatePicker from '../../components/common/CalendarDatePicker.vue'
import AuditImageThumbnail from './component/AuditImageThumbnail.vue'
import HudFilterToggle from '../../components/common/HudFilterToggle.vue'
import HudDisclosure from '../../components/common/HudDisclosure.vue'
import { parseIsoCalendarDay } from '../../utils/calendarDate'
import { deleteAllVocabularyAuditRows, deleteVocabularyAuditRows, getVocabularyAudit } from './service/vocabularyAudit.service'
import { buildAuditParams, emptyAuditFilters, groupAuditEntries, printableAuditValue } from './utils/vocabularyAudit'
import type { VocabularyAuditAction, VocabularyAuditEntry, VocabularyAuditFilters } from './interface/vocabularyAudit'
import messages from './language/vocabularyAudit'

const { t, te, locale } = useI18n({ useScope: 'local', messages })
const toast = useToast()
const auth = useAuthStore()
const bulkLabels = computed(() => ({
  selected: t('audit.bulkSelected'), hint: t('audit.bulkHint'), processing: t('audit.bulkDeleting'),
  delete: t('audit.bulkDeleteSelected'), deleteAll: t('audit.bulkDeleteAll'), selectAll: t('audit.bulkSelectPage'),
  deselectAll: t('audit.bulkDeselectPage'), clear: t('audit.bulkClear'),
  title: t('audit.bulkTitle'), idleHint: t('audit.bulkIdleHint'), pageScope: t('audit.bulkPageScope'),
  enterSelection: t('audit.bulkEnterSelection'), exitSelection: t('audit.bulkExitSelection'),
}))
const actionKeys: VocabularyAuditAction[] = ['vocabulary_created', 'vocabulary_updated', 'vocabulary_deleted']
const actionLabel = { vocabulary_created: 'audit.added', vocabulary_updated: 'audit.edited', vocabulary_deleted: 'audit.deleted' }
const actionOptions = computed(() => [
  { value: '', label: t('audit.allActions') },
  ...actionKeys.map(action => ({ value: action, label: t(actionLabel[action]) })),
])
const actionSentence = { vocabulary_created: 'created', vocabulary_updated: 'updated', vocabulary_deleted: 'deleted' }
const actionIcon = {
  vocabulary_created: 'M12 5v14M5 12h14',
  vocabulary_updated: 'm5 15-.7 4.7 4.7-.7L20 8l-4-4L5 15Zm9-9 4 4',
  vocabulary_deleted: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13m-7 4v5m4-5v5',
}
const draft = ref(emptyAuditFilters())
const active = ref(emptyAuditFilters())
const validation = ref(false)
const entries = ref<VocabularyAuditEntry[]>([])
const openDetails = ref(new Set<string>())
const meta = ref({ page: 1, limit: 20, total: 0, pageCount: 0 })
const loading = ref(true)
const failed = ref(false)
const resultSection = ref<HTMLElement | null>(null)
const groups = computed(() => groupAuditEntries(entries.value))
type FilterChipKind = 'search' | 'action' | 'date'
const filterId = useId() + '-audit-filters'
const filterTitleId = filterId + '-title'
const filterRegionId = filterId + '-region'
const filterHeader = ref<HTMLElement | null>(null)
const filterRegion = ref<{ $el: HTMLElement } | null>(null)
const filtersExpanded = ref(false)
const filterFormMounted = ref(false)
const draftDirty = computed(() => filterSignature(draft.value) !== filterSignature(active.value))
const chips = computed<{ kind: FilterChipKind; text: string }[]>(() => {
  const { action, search, from, to } = active.value
  const result: { kind: FilterChipKind; text: string }[] = []
  if (search) result.push({ kind: 'search', text: search })
  if (action) result.push({ kind: 'action', text: t(actionLabel[action]) })
  if (from && to) result.push({ kind: 'date', text: formatFilterDate(from) + ' → ' + formatFilterDate(to) })
  else if (from) result.push({ kind: 'date', text: t('audit.filterFrom', { date: formatFilterDate(from) }) })
  else if (to) result.push({ kind: 'date', text: t('audit.filterTo', { date: formatFilterDate(to) }) })
  return result
})
const isFiltered = computed(() => chips.value.length > 0)
const selectionToolbar = ref<HTMLElement | null>(null)
const selectionMode = ref(false)
const selectedIds = ref(new Set<string>())
const bulkDeleting = ref(false)
const allPageSelected = computed(() => entries.value.length > 0 && entries.value.every(record => selectedIds.value.has(record.id)))
const canDeleteAll = computed(() => meta.value.total > 0 || isFiltered.value)
let viewClosed = false
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone?.replace(/_/g, ' ') ?? ''
const dateFormat = computed(() => new Intl.DateTimeFormat(locale.value, { weekday: 'long', year: 'numeric', month: 'long', day: '2-digit' }))
const shortDateFormat = computed(() => new Intl.DateTimeFormat(locale.value, { year: 'numeric', month: '2-digit', day: '2-digit' }))
const clockFormat = computed(() => new Intl.DateTimeFormat(locale.value, { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }))
let currentRequest: AbortController | null = null
let previousRequest: { page: number; filters: VocabularyAuditFilters; collapseOnMobile: boolean } | null = null
let disclosureRevision = 0
let closeTimer: number | undefined

function formatDate(value?: string) {
  const date = new Date(value ?? '')
  return Number.isNaN(date.getTime()) ? t('audit.unknownTime') : dateFormat.value.format(date)
}
function formatShortDate(value: string) {
  return shortDateFormat.value.format(new Date(value))
}
function formatClock(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : clockFormat.value.format(date)
}
function sentence(record: VocabularyAuditEntry) {
  const stem = actionSentence[record.action]
  return record.word ? t(`audit.${stem}Sentence`, { word: record.word }) : t(`audit.${stem}Generic`)
}
function fieldLabel(field: string) {
  return te(`audit.${field}`) ? t(`audit.${field}`) : field
}
function setDetailsOpen(id: string, event: Event) {
  const details = event.currentTarget
  if (details instanceof HTMLDetailsElement && details.open) openDetails.value.add(id)
  else openDetails.value.delete(id)
}
function displayValue(field: string, value: unknown, previous?: unknown) {
  const blank = t('audit.emptyValue')
  if (['audio', 'video'].includes(field)) {
    return value ? t(previous ? 'audit.replaced' : 'audit.attached') : blank
  }
  if (typeof value === 'boolean') return t(value ? 'audit.enabled' : 'audit.disabled')
  return printableAuditValue(value, blank)
}

function filterSignature(filters: VocabularyAuditFilters) {
  return JSON.stringify([filters.action, filters.search.trim(), filters.from, filters.to])
}

function formatFilterDate(value: string) {
  const date = parseIsoCalendarDay(value)
  return date ? shortDateFormat.value.format(date) : value
}

function focusFilterToggle() {
  filterHeader.value?.querySelector<HTMLButtonElement>('[data-testid="vocabulary-audit-filter-toggle"]')?.focus({ preventScroll: true })
}

function setExpanded(next: boolean) {
  const inside = !next && filterRegion.value?.$el?.contains(document.activeElement)
  if (inside) focusFilterToggle()
  if (closeTimer !== undefined) window.clearTimeout(closeTimer)
  filtersExpanded.value = next
  if (next) filterFormMounted.value = true
  else if (document.body.dataset.seasonalEvent && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // Allow the shared exit animation to read its height; only the controls
    // unmount afterward, never the draft held by this view.
    closeTimer = window.setTimeout(() => { filterFormMounted.value = false }, 210)
  } else filterFormMounted.value = false
}

function toggleFilters() {
  disclosureRevision++
  setExpanded(!filtersExpanded.value)
}

async function load(page = 1, filters = active.value, collapseOnMobile = false) {
  currentRequest?.abort()
  const request = new AbortController()
  const snapshot = { ...filters }
  openDetails.value.clear()
  previousRequest = { page, filters: snapshot, collapseOnMobile }
  const startRevision = disclosureRevision
  currentRequest = request
  loading.value = true
  failed.value = false
  try {
    let payload = await getVocabularyAudit(buildAuditParams(page, snapshot), request.signal)
    if (request.signal.aborted) return false
    const finalPage = Math.max(1, payload.meta.pageCount)
    if (!payload.data.length && page > finalPage) {
      payload = await getVocabularyAudit(buildAuditParams(finalPage, snapshot), request.signal)
      if (request.signal.aborted) return false
    }
    if (payload.meta.page !== meta.value.page || filterSignature(snapshot) !== filterSignature(active.value)) clearSelection()
    else {
      const visibleIds = new Set(payload.data.map(record => record.id))
      selectedIds.value = new Set([...selectedIds.value].filter(id => visibleIds.has(id)))
    }
    entries.value = payload.data
    meta.value = payload.meta
    active.value = snapshot
    if (collapseOnMobile && startRevision === disclosureRevision &&
      filterSignature(draft.value) === filterSignature(snapshot) &&
      window.matchMedia('(max-width: 767px)').matches) {
      setExpanded(false)
    }
    return true
  } catch {
    if (!request.signal.aborted) {
      failed.value = true
      if (collapseOnMobile) setExpanded(true)
    }
    return false
  } finally {
    if (!request.signal.aborted) loading.value = false
  }
}

function retryFilters() {
  if (bulkDeleting.value) return
  if (previousRequest) void load(previousRequest.page, previousRequest.filters, previousRequest.collapseOnMobile)
}

function setAction(value: string | string[]) {
  draft.value.action = actionKeys.find(action => action === value) ?? ''
}

function applyFilters() {
  if (bulkDeleting.value) return
  validation.value = !!(draft.value.from && draft.value.to && draft.value.from > draft.value.to)
  if (validation.value) return
  void load(1, { ...draft.value, search: draft.value.search.trim() }, true)
}

function resetFilters() {
  if (bulkDeleting.value) return
  draft.value = emptyAuditFilters()
  validation.value = false
  if (filterSignature(draft.value) !== filterSignature(active.value) || failed.value || loading.value || meta.value.page !== 1) {
    void load(1, draft.value)
  }
}

async function clearChip(kind: FilterChipKind) {
  if (bulkDeleting.value) return
  const originalFocus = document.activeElement
  const chipHasFocus = originalFocus instanceof HTMLElement && originalFocus.dataset.filter === kind
  const fields = kind === 'date' ? ['from', 'to'] as const : [kind]
  const next = { ...active.value }
  for (const key of fields) {
    if (draft.value[key].trim() === active.value[key]) draft.value[key] = ''
    next[key] = ''
  }
  validation.value = false
  if (await load(1, next) && chipHasFocus) {
    await nextTick()
    if (document.activeElement === document.body) focusFilterToggle()
  }
}

async function changePage(page: number) {
  if (bulkDeleting.value) return
  if (await load(page)) {
    await nextTick()
    resultSection.value?.focus()
  }
}
function focusSelectionTool(tool: 'enter-selection' | 'select-page') {
  void nextTick(() => selectionToolbar.value?.querySelector<HTMLButtonElement>(`[data-testid="vocabulary-audit-${tool}"]`)?.focus({ preventScroll: true }))
}
function startSelection() {
  if (loading.value || bulkDeleting.value || !entries.value.length) return
  clearSelection()
  selectionMode.value = true
  focusSelectionTool('select-page')
}
function finishSelection(restoreFocus = false) {
  clearSelection()
  selectionMode.value = false
  if (restoreFocus) focusSelectionTool('enter-selection')
}
function toggleRowSelection(id: string, checked: boolean) {
  if (!selectionMode.value || loading.value || bulkDeleting.value) return
  if (checked) selectedIds.value.add(id)
  else selectedIds.value.delete(id)
}
function clearSelection() {
  selectedIds.value.clear()
}
function togglePageSelection() {
  if (!selectionMode.value || loading.value || bulkDeleting.value) return
  if (allPageSelected.value) clearSelection()
  else selectedIds.value = new Set(entries.value.map(record => record.id))
}
function requestDeletion(mode: 'selected' | 'all') {
  const token = auth.token
  if (!token || loading.value || bulkDeleting.value) return
  const ids = Array.from(selectedIds.value)
  if (mode === 'selected' && (!selectionMode.value || !ids.length)) return
  if (mode === 'all' && !canDeleteAll.value) return
  const message = mode === 'all' ? t('audit.bulkConfirmAll') : t('audit.bulkConfirmSelected', { count: ids.length })
  toast.confirm(message, async () => {
    if (viewClosed || auth.token !== token || bulkDeleting.value) return
    if (loading.value || (mode === 'selected' && (ids.length !== selectedIds.value.size || ids.some(id => !selectedIds.value.has(id))))) {
      toast.showWarning(t('audit.bulkChanged'))
      return
    }
    bulkDeleting.value = true
    const request = new AbortController()
    // If backend discovery delays Axios, a session switch must not dispatch
    // a confirmation accepted by the previous account with the new token.
    const stopAuthWatch = watch(() => auth.token, value => {
      if (value !== token) request.abort()
    }, { flush: 'sync' })
    try {
      const { count } = mode === 'all' ? await deleteAllVocabularyAuditRows(request.signal) : await deleteVocabularyAuditRows(ids, request.signal)
      if (viewClosed || auth.token !== token) return
      openDetails.value.clear()
      finishSelection()
      const deleted = new Set(ids)
      entries.value = mode === 'all' ? [] : entries.value.filter(record => !deleted.has(record.id))
      const total = mode === 'all' ? 0 : Math.max(0, meta.value.total - count)
      meta.value = { ...meta.value, total, pageCount: Math.max(1, Math.ceil(total / meta.value.limit)) }
      if (count) toast.showSuccess(t('audit.bulkDeleted', { count }))
      else toast.showInfo(t('audit.bulkNothing'))
      await load(mode === 'all' ? 1 : Math.min(meta.value.page, meta.value.pageCount))
    } catch {
      if (!viewClosed && auth.token === token) toast.showError(t('audit.bulkError'))
    } finally {
      stopAuthWatch()
      bulkDeleting.value = false
    }
  }, { type: 'error', label: t('audit.bulkConfirm') })
}

onMounted(() => { void load() })
onBeforeUnmount(() => {
  viewClosed = true
  currentRequest?.abort()
  if (closeTimer !== undefined) window.clearTimeout(closeTimer)
})
</script>

<style scoped>
.audit-surface {
  --audit-accent: var(--seasonal-accent, var(--normal-focus, rgb(var(--app-primary-500))));
  --audit-line: var(--normal-line, color-mix(in srgb, var(--audit-accent) 20%, transparent));
  border: 1px solid var(--audit-line);
  border-radius: 1.3rem;
  background: var(--normal-surface, transparent);
}
.audit-hero {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem;
  padding: clamp(1rem, 4vw, 2rem);
  background-image: radial-gradient(ellipse at 100% 0%, color-mix(in srgb,var(--audit-accent) 13%,transparent),transparent 70%);
}
.audit-brand { display: flex; align-items: flex-start; gap: clamp(.65rem, 3vw, 1rem); min-width: 0; }
.audit-emblem {
  @apply bg-primary-50 text-primary-700 dark:bg-white/10 dark:text-primary-200;
  display: grid; flex: none; place-items: center; width: 2.9rem; height: 2.9rem; border-radius: .9rem;
  border: 1px solid var(--audit-line);
  background: color-mix(in srgb,var(--audit-accent) 13%,transparent);
}
.audit-hero h1 { margin: 0; font-size: clamp(1.55rem, 6vw, 2.6rem); font-weight: 800; letter-spacing: -.025em; line-height: 1.15; overflow-wrap: anywhere; }
.audit-hero p { @apply text-gray-600 dark:text-gray-300; margin: .55rem 0 0; max-width: 39rem; font-size: .92rem; line-height: 1.55; }
.audit-filters { margin-top: 1rem; padding: clamp(.85rem, 3vw, 1.3rem); }
.audit-filter-header, .audit-filter-header-actions, .audit-filter-title { display: flex; align-items: center; gap: .6rem; min-width: 0; }
.audit-filter-header { justify-content: space-between; flex-wrap: wrap; column-gap: 1rem; }
.audit-filter-header-actions { flex-wrap: wrap; justify-content: flex-end; margin-inline-start: auto; }
.audit-filter-title h2 { font-size: 1rem; font-weight: 800; }
.audit-filter-title p { @apply text-gray-600 dark:text-gray-300; font-size: .76rem; overflow-wrap: anywhere; }
.audit-filter-icon {
  display: grid; flex: none; place-items: center; width: 2.3rem; height: 2.3rem; border-radius: .74rem;
  border: 1px solid var(--audit-line); background: color-mix(in srgb,var(--audit-accent) 12%,transparent);
}
.audit-filter-draft { @apply text-gray-600 dark:text-gray-300; font-size: .75rem; font-weight: 650; max-width: 14rem; overflow-wrap: anywhere; }
.audit-applied { display: flex; flex-wrap: wrap; align-items: center; gap: .35rem; margin-top: .55rem; }
.audit-chip, .audit-chip-reset {
  display: inline-flex; max-width: 100%; min-height: 36px; align-items: center; gap: .5rem; border-radius: 99px;
  font-size: .75rem; font-weight: 700; padding: .22rem .65rem;
}
.audit-chip { border: 1px solid var(--audit-line); background: color-mix(in srgb,var(--audit-accent) 10%,transparent); }
.audit-chip:hover { background: color-mix(in srgb,var(--audit-accent) 15%,transparent); }
.audit-chip-reset { text-decoration: underline; text-underline-offset: .18em; }
.audit-chip:focus-visible, .audit-chip-reset:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }
.audit-filter-form { border-top: 1px solid var(--audit-line); margin-top: .75rem; padding-top: .75rem; }
.audit-filter-header-actions :deep(.hud-filter-toggle) { max-width: 100%; }
@media (prefers-reduced-motion: no-preference) {
  :global(body:not([data-seasonal-event])) .audit-filter-form--open { animation: audit-filter-reveal .18s ease-out; }
  @keyframes audit-filter-reveal { from { opacity: 0; transform: translateY(-3px); } to { opacity: 1; transform: translateY(0); } }
}
.audit-filter-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: .75rem; align-items: end; }
.audit-filter-grid > label { @apply text-sm font-medium text-black/70 dark:text-white/70; display: grid; min-width: 0; align-content: start; gap: .5rem; }
.audit-filter-grid input {
  @apply bg-white text-gray-900 dark:bg-black/50 dark:text-gray-100;
  border: 1px solid var(--audit-line); border-radius: .75rem;
  width: 100%; min-width: 0; font-size: 1rem; font-weight: 500; padding: .45rem .55rem;
}
.audit-filter-grid input, .audit-filter-grid :deep(button[aria-haspopup]) {
  box-sizing: border-box; height: 3rem; min-height: 3rem;
}
.audit-filter-buttons, .audit-results-meta { display: flex; flex-wrap: wrap; gap: .6rem; }
.audit-filter-buttons { justify-content: end; margin-top: .85rem; }
.audit-primary, .audit-secondary {
  @apply font-semibold text-sm;
  display: inline-flex; align-items: center; justify-content: center; gap: .4rem; min-height: 44px;
  border: 1px solid var(--audit-line, currentColor); border-radius: .75rem; padding: .5rem .9rem;
  transition: background-color .18s, border-color .18s;
}
.audit-primary { @apply bg-primary-700 text-white hover:bg-primary-800; }
.audit-secondary { @apply border-gray-200 hover:bg-gray-50 dark:border-white/10 dark:hover:bg-white/10; }
.audit-primary:focus-visible, .audit-secondary:focus-visible, .audit-filter-grid input:focus-visible, summary:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.audit-secondary:disabled { opacity: .45; }
.audit-validation { @apply mt-2 text-sm font-semibold text-red-700 dark:text-red-300; }
.audit-results { margin-top: 1.15rem; }
.audit-results-meta { @apply text-sm text-gray-600 dark:text-gray-300; justify-content: space-between; padding: .25rem 0; }
.audit-group { margin-top: 1.2rem; }
.audit-group > h2 { font-size: clamp(1rem, 4vw, 1.18rem); font-weight: 800; margin-bottom: .75rem; }
.audit-timeline { position: relative; display: grid; gap: .7rem; }
.audit-timeline::before {
  @apply bg-gray-200 dark:bg-white/10;
  content: ''; position: absolute; inset: .75rem auto .75rem 1rem; width: 1px;
}
.audit-row { position: relative; display: grid; grid-template-columns: 2rem minmax(0,1fr); gap: clamp(.45rem, 2vw, .85rem); }
.audit-marker {
  display: grid; place-items: center; z-index: 1; margin-top: .85rem; width: 2rem; height: 2rem; border-radius: 50%;
  @apply border border-current;
}
.audit-marker, .audit-action { @apply bg-primary-50 text-primary-800 dark:bg-primary-900 dark:text-primary-200; }
.audit-row[data-action='vocabulary_created'] :is(.audit-marker,.audit-action) { @apply bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-200; }
.audit-row[data-action='vocabulary_deleted'] :is(.audit-marker,.audit-action) { @apply bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200; }
.audit-item { min-width: 0; padding: clamp(.75rem, 3vw, 1.15rem); }
.audit-item-top {
  @apply text-gray-600 dark:text-gray-300;
  display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .35rem; font-size: .78rem; font-variant-numeric: tabular-nums;
}
.audit-action { border-radius: 100vw; padding: .2rem .55rem; font-size: .72rem; font-weight: 700; }
.audit-row-tail { display: inline-flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: .6rem; margin-inline-start: auto; }
.audit-select-row { @apply shrink-0; }
.audit-row[data-selected='true'] .audit-item { border-color: var(--audit-accent); }
.audit-sentence { margin-top: .55rem; font-size: clamp(.94rem, 4vw, 1.1rem); font-weight: 750; line-height: 1.45; overflow-wrap: anywhere; }
.audit-meaning { @apply text-gray-600 dark:text-gray-300; margin-top: .28rem; font-size: .86rem; overflow-wrap: anywhere; }
.audit-details { margin-top: .55rem; }
.audit-details summary {
  list-style: none; display: inline-flex; align-items: center; gap: .5rem; min-height: 38px; cursor: pointer;
  font-size: .85rem; font-weight: 700;
}
.audit-details summary::-webkit-details-marker { display: none; }
.audit-detail-chevron {
  flex: none; box-sizing: content-box; width: 1rem; height: 1rem; padding: .12rem;
  border: 1px solid var(--audit-line); border-radius: .45rem;
  background: color-mix(in srgb,var(--audit-accent) 9%,transparent);
  transition: transform .18s ease;
}
.audit-details[open] .audit-detail-chevron { transform: rotate(180deg); }
.audit-change-list { border-top: 1px solid var(--audit-line); }
.audit-change-list > div { margin-top: .55rem; }
.audit-change-list dt { font-size: .85rem; font-weight: 750; margin-bottom: .25rem; overflow-wrap: anywhere; }
.audit-change-list dd { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(9.5rem,100%),1fr)); gap: .4rem; margin: 0; }
.audit-change-list dd > div { @apply bg-gray-50 dark:bg-white/5; min-width: 0; border-radius: .65rem; padding: .45rem .55rem; white-space: pre-wrap; overflow-wrap: anywhere; }
.audit-change-list dd small { @apply text-gray-600 dark:text-gray-300; display: block; font-size: .72rem; font-weight: 650; white-space: normal; }
.audit-change-list dd span { font-size: .85rem; }
.audit-message { padding: 1.3rem; text-align: center; }
.audit-message h2 { font-weight: 750; }
.audit-message p { @apply text-gray-600 dark:text-gray-300; }
.audit-message button { margin-top: .75rem; }
@media (min-width: 765px) { .audit-filter-grid { grid-template-columns: minmax(0,1.6fr) repeat(3,minmax(0,1fr)); } }
@media (prefers-reduced-motion: reduce) {
  [data-testid="vocabulary-audit"] * { animation: none !important; transition: none !important; }
  .audit-item { opacity: 1 !important; transform: none !important; }
}
</style>
