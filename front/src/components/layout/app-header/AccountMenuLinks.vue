<template>
  <nav ref="menu" class="flex flex-col gap-1" :aria-label="t('header.accountMenu.label')" @keydown.esc.stop.prevent="dismiss">
    <div class="flex items-center justify-between gap-2 px-2">
      <span class="text-xs font-semibold text-gray-500 dark:text-gray-400">
        {{ t(allOpen ? 'header.accountMenu.label' : 'header.accountMenu.shortcuts') }}
      </span>
      <button
        type="button" class="account-toggle inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary-700 hover:bg-primary-50 dark:text-primary-300 dark:hover:bg-white/10"
        :aria-expanded="allOpen" :aria-controls="listId" @click="allOpen = !allOpen"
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
      <li v-for="item in visibleLinks" :key="item.to" class="relative flex min-w-0 items-center">
        <RouterLink
          :to="item.to" class="account-link flex min-w-0 flex-1 rounded-lg text-sm font-medium leading-snug text-gray-700 hover:bg-primary-50 hover:text-primary-500 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-primary-400"
          :class="allOpen ? 'min-h-11 items-center gap-3 px-3 py-2' : 'account-tile h-full flex-col items-start gap-2 border border-gray-200 bg-gray-50 px-3 py-2.5 dark:border-white/10 dark:bg-white/5'"
          @click="choose(item.label, $event)"
        >
          <span class="account-symbol" aria-hidden="true">
            <SeasonalHeaderIcon :kind="item.icon" compact>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path :d="item.path" />
              </svg>
            </SeasonalHeaderIcon>
          </span>
          <span class="break-words">{{ t('header.' + item.label) }}</span>
        </RouterLink>
        <button
          v-if="allOpen" type="button" class="account-pin grid h-11 w-11 shrink-0 place-items-center rounded-lg text-gray-500 hover:bg-primary-50 dark:text-gray-400 dark:hover:bg-white/10"
          :aria-pressed="state.pinned === item.label" :aria-label="pinLabel(item.label)" :title="state.pinned === item.label ? t('header.accountMenu.unpin') : pinLabel(item.label)"
          @click="togglePin(item.label)"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" :fill="state.pinned === item.label ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="m15 3 6 6-3 1-4 4v3l-2 2-7-7 2-2h3l4-4zM9 15l-6 6" />
          </svg>
        </button>
        <svg v-else-if="state.pinned === item.label" aria-hidden="true" class="account-pin-mark pointer-events-none absolute right-2 top-2 text-primary-600 dark:text-primary-300" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-linecap="round">
          <path d="m15 3 6 6-3 1-4 4v3l-2 2-7-7 2-2h3l4-4zM9 15l-6 6" />
        </svg>
      </li>
    </ul>

    <div class="mt-1 border-t border-gray-200 pt-1 dark:border-white/10">
      <slot name="logout" />
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth.store'
import SeasonalHeaderIcon from './SeasonalHeaderIcon.vue'
import { accountLinks, decodeShortcuts, historyLimit, menuContext, pickShortcuts, type LinkId, type Shortcuts } from './accountShortcuts'

const { t } = useI18n()
const route = useRoute()
const auth = useAuthStore()
const emit = defineEmits<{ close: [] }>()
const menu = ref<HTMLElement>()
const listId = useId() + '-account-links'
const allOpen = ref(false)
const state = ref<Shortcuts>(decodeShortcuts(null))
const preferenceKey = computed(() => auth.user?.id ? 'vocabmaster.account-menu.' + auth.user.id : null)
const visibleLinks = computed(() => allOpen.value ? accountLinks : pickShortcuts(state.value, route.path))

function read(key: string | null, fallback: Shortcuts) {
  try {
    const raw = key && localStorage.getItem(key)
    return raw ? decodeShortcuts(raw) : fallback
  } catch { return fallback }
}

watch(preferenceKey, key => {
  allOpen.value = false
  state.value = read(key, decodeShortcuts(null))
}, { immediate: true })

function update(change: (latest: Shortcuts) => Shortcuts) {
  const key = preferenceKey.value
  state.value = change(read(key, state.value))
  if (key) {
    try { localStorage.setItem(key, JSON.stringify(state.value)) }
    catch { /* Keep the current menu usable when storage is unavailable. */ }
  }
}

function choose(to: LinkId, event: MouseEvent) {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  const from = menuContext(route.path)
  update(latest => ({ ...latest, recent: [{ from, to }, ...latest.recent].slice(0, historyLimit) }))
  emit('close')
}

function togglePin(id: LinkId) {
  update(latest => ({ ...latest, pinned: latest.pinned === id ? null : id }))
}

function pinLabel(id: LinkId) {
  return t('header.accountMenu.pin', { item: t('header.' + id) })
}

function dismiss() {
  const panel = menu.value?.closest('[data-account-menu-panel]')
  const trigger = panel?.closest('header')?.querySelector<HTMLButtonElement>(`[aria-controls="${panel.id}"]`)
  emit('close')
  trigger?.focus()
}
</script>

<style scoped>
.account-symbol { @apply shrink-0 text-primary-600 dark:text-primary-300; }
.account-pin[aria-pressed='true'], .account-link[aria-current='page'] {
  @apply bg-primary-50 text-primary-700 dark:bg-white/10 dark:text-primary-300;
}
[data-seasonal-event] .account-tile { border-color: var(--event-line); }
[data-seasonal-event] .account-symbol,
[data-seasonal-event] .account-pin-mark,
[data-seasonal-event] .account-toggle { color: var(--seasonal-ink); }
[data-seasonal-event] .account-pin[aria-pressed='true'],
[data-seasonal-event] .account-link[aria-current='page'] {
  background-color: var(--event-hover);
  color: var(--seasonal-ink);
}
</style>
