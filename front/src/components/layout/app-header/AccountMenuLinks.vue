<template>
  <nav ref="menu" class="flex flex-col gap-1" :aria-label="t('header.accountMenu.label')" @keydown.esc.stop.prevent="dismiss" @click="dismissPinOnOutside">
    <div class="flex items-center justify-between gap-2 px-2">
      <span class="text-xs font-semibold text-gray-500 dark:text-gray-400">
        {{ t(allOpen ? 'header.accountMenu.label' : 'header.accountMenu.shortcuts') }}
      </span>
      <button
        type="button" class="account-toggle inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary-700 hover:bg-primary-50 dark:text-primary-300 dark:hover:bg-white/10"
        data-testid="account-menu-expand" :aria-expanded="allOpen" :aria-controls="listId" @click="allOpen = !allOpen"
      >
        {{ t(allOpen ? 'header.accountMenu.collapse' : 'header.accountMenu.showAll') }}
        <SeasonalHeaderIcon kind="chevron" :size="14" :expanded="allOpen">
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </SeasonalHeaderIcon>
      </button>
    </div>

    <ul :id="listId" :class="allOpen ? 'flex flex-col' : 'grid grid-cols-2 gap-2'">
      <li v-for="item in visibleLinks" :key="item.to" class="relative flex min-w-0 items-center" :class="{ 'flex-wrap': allOpen }">
        <RouterLink
          :to="item.to" class="account-link flex min-w-0 flex-1 rounded-lg text-sm font-medium leading-snug text-gray-700 hover:bg-primary-50 hover:text-primary-500 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-primary-400"
          :class="allOpen ? 'min-h-11 items-center gap-3 py-2 pl-3 pr-1' : 'account-tile h-full flex-col items-start gap-2 border border-gray-200 bg-gray-50 px-3 py-2.5 dark:border-white/10 dark:bg-white/5'"
          :data-testid="item.label === vocabularyAuditPinId ? 'vocabulary-audit-menu' : undefined"
          @click="choose(item.label, $event)"
        >
          <span class="account-symbol" aria-hidden="true">
            <SeasonalHeaderIcon :kind="item.icon" compact>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path :d="item.path" />
              </svg>
            </SeasonalHeaderIcon>
          </span>
          <span class="break-words">{{ linkLabel(item.label) }}</span>
        </RouterLink>
        <button v-if="allOpen" type="button"
          class="account-pin grid h-11 w-11 shrink-0 place-items-center rounded-lg text-gray-500 hover:bg-primary-50 dark:text-gray-400 dark:hover:bg-white/10"
          :data-pin-item="item.label" :data-pin-slot="pins.indexOf(item.label) + 1 || undefined"
          :data-pinned="pins.includes(item.label)" :aria-expanded="pinEditor === item.label"
          :aria-controls="pinEditor === item.label ? listId + '-' + item.label + '-pin' : undefined"
          :aria-label="pinTriggerLabel(item.label)" :title="pinTriggerLabel(item.label)"
          @click="openPinEditor(item.label)">
          <span class="relative inline-flex h-5 w-6 items-center justify-center" aria-hidden="true">
            <svg class="shrink-0" width="16" height="16" viewBox="0 0 24 24" :fill="pins.includes(item.label) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <path d="m15 3 6 6-3 1-4 4v3l-2 2-7-7 2-2h3l4-4zM9 15l-6 6" />
            </svg>
            <span v-if="pins.includes(item.label)" class="absolute -right-1 -top-1 text-[10px] font-semibold leading-none tabular-nums">{{ pins.indexOf(item.label) + 1 }}</span>
          </span>
        </button>
        <span v-else-if="pins.includes(item.label)" :data-pin-slot="pins.indexOf(item.label) + 1"
          class="account-pin-mark pointer-events-none absolute right-2 top-2 inline-flex items-center gap-0.5 text-xs font-semibold text-primary-600 dark:text-primary-300"
          :title="t('header.accountMenu.pinnedSlot', { slot: pins.indexOf(item.label) + 1 })">
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-linecap="round">
            <path d="m15 3 6 6-3 1-4 4v3l-2 2-7-7 2-2h3l4-4zM9 15l-6 6" />
          </svg>
          <span>{{ pins.indexOf(item.label) + 1 }}</span>
        </span>

        <div v-if="allOpen && pinEditor === item.label" :id="listId + '-' + item.label + '-pin'"
          class="account-pin-options mb-1 ml-3 mr-1 grid min-w-0 flex-1 basis-full grid-cols-2 gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1 dark:border-white/10 dark:bg-white/5"
          role="group" :aria-label="pinTriggerLabel(item.label)">
          <button v-for="slot in pinSlots" :key="slot" type="button"
            class="account-pin-choice inline-flex min-h-10 min-w-0 items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-gray-700 hover:bg-primary-50 dark:text-gray-300 dark:hover:bg-white/10"
            :data-pin-slot="slot + 1" :aria-pressed="pins[slot] === item.label"
            :aria-label="pinLabel(item.label, slot)" :title="pinLabel(item.label, slot)"
            @click="togglePin(item.label, slot)">
            {{ t('header.accountMenu.slotLabel', { slot: slot + 1 }) }}
            <svg v-if="pins[slot] === item.label" aria-hidden="true" class="shrink-0" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6" /></svg>
          </button>
        </div>
      </li>
    </ul>

    <div class="mt-1 border-t border-gray-200 pt-1 dark:border-white/10">
      <slot name="logout" />
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth.store'
import SeasonalHeaderIcon from './SeasonalHeaderIcon.vue'
import { accountLinks, decodeShortcuts, historyLimit, menuContext, normalizePins, pickShortcuts, pinSlots, toggleShortcutPin, vocabularyAuditPinId, type LinkId, type PinSlot, type Shortcuts } from './accountShortcuts'
import { pendingAccountPins, saveAccountPins } from './accountShortcutPreferences'
import { useToast } from '@/composables/useToast'

const { t } = useI18n()
const route = useRoute()
const auth = useAuthStore()
const { showError } = useToast()
const emit = defineEmits<{ close: [] }>()
const menu = ref<HTMLElement>()
const listId = useId() + '-account-links'
const allOpen = ref(false)
const pinEditor = ref<LinkId | null>(null)
watch(allOpen, () => { pinEditor.value = null })
const state = ref<Shortcuts>(decodeShortcuts(null))
const preferenceKey = computed(() => auth.user?.id ? 'vocabmaster.account-menu.' + auth.user.id : null)
const pins = computed(() => {
  const pending = auth.user?.id ? pendingAccountPins.get(auth.user.id) : undefined
  if (pending?.token === auth.token) return pending.pins
  return Array.isArray(auth.user?.accountMenuPins) ? normalizePins(auth.user.accountMenuPins) : state.value.pinned
})
const visibleLinks = computed(() => allOpen.value ? accountLinks : pickShortcuts({ ...state.value, pinned: pins.value }, route.path))

function read(key: string | null, fallback: Shortcuts) {
  try {
    const raw = key && localStorage.getItem(key)
    return raw ? decodeShortcuts(raw) : fallback
  } catch { return fallback }
}

watch(preferenceKey, key => {
  allOpen.value = false
  pinEditor.value = null
  state.value = read(key, decodeShortcuts(null))
}, { immediate: true })

const reportPinError = () => showError(t('header.accountMenu.saveError'))
// Import a legacy local pin once, only when the server has never stored a preference.
watch([preferenceKey, () => auth.user?.accountMenuPins, () => auth.token], () => {
  const id = auth.user?.id
  if (id && auth.user?.accountMenuPins === null && !pendingAccountPins.has(id) && state.value.pinned.some(pin => pin !== null)) {
    saveAccountPins(auth, state.value.pinned, reportPinError)
  }
}, { immediate: true })

function update(change: (latest: Shortcuts) => Shortcuts) {
  const key = preferenceKey.value
  state.value = change(read(key, state.value))
  if (key) {
    try { localStorage.setItem(key, JSON.stringify(state.value)) }
    catch { /* Keep the current menu usable when storage is unavailable. */ }
  }
}

function linkLabel(id: LinkId) {
  return t(id === vocabularyAuditPinId ? 'header.vocabularyAudit' : 'header.' + id)
}

function choose(to: LinkId, event: MouseEvent) {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  if (to !== vocabularyAuditPinId) {
    const from = menuContext(route.path)
    update(latest => ({ ...latest, recent: [{ from, to }, ...latest.recent].slice(0, historyLimit) }))
  }
  emit('close')
}

function closePinEditor(restoreFocus = false) {
  const id = pinEditor.value
  pinEditor.value = null
  if (restoreFocus && id) menu.value?.querySelector<HTMLButtonElement>('[data-pin-item="' + id + '"]')?.focus({ preventScroll: true })
}

async function openPinEditor(id: LinkId) {
  if (pinEditor.value === id) {
    closePinEditor(true)
    return
  }
  pinEditor.value = id
  await nextTick()
  if (pinEditor.value !== id) return
  const options = menu.value?.querySelector<HTMLElement>('.account-pin-options')
  if (!options) return
  // Keep the picker visible even in the scrollable mobile account panel.
  const panel = options.closest<HTMLElement>('[data-account-menu-panel]')
  if (panel) {
    const bottom = options.getBoundingClientRect().bottom - panel.getBoundingClientRect().bottom + 8
    if (bottom > 0) panel.scrollTop += bottom
  }
  const selected = options.querySelector<HTMLButtonElement>('[aria-pressed="true"]') ?? options.querySelector<HTMLButtonElement>('button')
  selected?.focus({ preventScroll: true })
}

function dismissPinOnOutside(event: MouseEvent) {
  if (pinEditor.value && event.target instanceof Element && !event.target.closest('.account-pin, .account-pin-options')) closePinEditor()
}

function pinTriggerLabel(id: LinkId) {
  const item = linkLabel(id)
  const slot = pins.value.indexOf(id) + 1
  return slot ? t('header.accountMenu.editPinned', { item, slot }) : t('header.accountMenu.choosePinSlot', { item })
}

function togglePin(id: LinkId, slot: PinSlot) {
  saveAccountPins(auth, toggleShortcutPin(pins.value, id, slot), reportPinError)
  closePinEditor(true)
}

function pinLabel(id: LinkId, slot: PinSlot) {
  return t(pins.value[slot] === id ? 'header.accountMenu.unpin' : 'header.accountMenu.pin',
    { item: linkLabel(id), slot: slot + 1 })
}

function dismiss() {
  if (pinEditor.value) {
    closePinEditor(true)
    return
  }
  const panel = menu.value?.closest('[data-account-menu-panel]')
  const trigger = panel?.closest('header')?.querySelector<HTMLButtonElement>(`[aria-controls="${panel.id}"]`)
  emit('close')
  trigger?.focus()
}
</script>

<style scoped>
.account-symbol { @apply shrink-0 text-primary-600 dark:text-primary-300; }
.account-pin[data-pinned='true'], .account-pin[aria-expanded='true'],
.account-pin-choice[aria-pressed='true'], .account-link[aria-current='page'] {
  @apply bg-primary-50 text-primary-700 dark:bg-white/10 dark:text-primary-300;
}
[data-seasonal-event] .account-tile,
[data-seasonal-event] .account-pin-options { border-color: var(--event-line); }
[data-seasonal-event] .account-symbol,
[data-seasonal-event] .account-pin-mark,
[data-seasonal-event] .account-toggle { color: var(--seasonal-ink); }
[data-seasonal-event] .account-pin[data-pinned='true'],
[data-seasonal-event] .account-pin[aria-expanded='true'],
[data-seasonal-event] .account-pin-choice[aria-pressed='true'],
[data-seasonal-event] .account-link[aria-current='page'] {
  background-color: var(--event-hover);
  color: var(--seasonal-ink);
}
</style>
