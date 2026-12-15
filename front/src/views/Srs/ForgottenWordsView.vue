<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth.store'
import AppLoading from '@/components/AppLoading.vue'
import Pagination from '@/components/Pagination.vue'
import { srsService } from './service/srs.service'
import { useReplicaRefresh } from '../../composables/useReplicaRefresh'
import type { ForgottenWord, SrsPage } from './interface/srs.interface'

const { t, locale } = useI18n()
const auth = useAuthStore()
const page = ref(1)
const attempt = ref(0)
useReplicaRefresh(() => { attempt.value++ })
const result = ref<SrsPage<ForgottenWord>>()
const status = ref<'loading' | 'ready' | 'error'>('loading')
const dateFormat = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium' }))

watch(() => auth.token, () => { page.value = 1 })
watch([() => auth.token, page, attempt], async ([token, currentPage], _, onCleanup) => {
  let active = true
  onCleanup(() => { active = false })
  result.value = undefined
  status.value = 'loading'
  if (!token) return
  try {
    const { data } = await srsService.getForgottenWords({ page: currentPage, limit: 12 })
    if (active) {
      result.value = data
      status.value = 'ready'
    }
  } catch {
    if (active) status.value = 'error'
  }
}, { immediate: true })
</script>

<template>
  <div class="recall-page min-h-screen bg-white dark:bg-black px-4 pb-12 pt-5 text-gray-900 dark:text-white sm:px-7 sm:pt-8">
    <div class="mx-auto max-w-6xl">
      <header v-scroll-reveal data-seasonal-card class="recall-cover rounded-2xl border bg-gradient-to-br from-white to-gray-50 dark:from-white/5 dark:to-white/[0.02] border-gray-200 dark:border-white/10">
        <div class="recall-intro min-w-0">
          <h1 class="bg-gradient-to-r from-primary-500 to-secondary-500 bg-clip-text text-transparent text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            {{ t('srs.forgottenWords.title') }}
          </h1>
          <p class="mt-2 max-w-xl text-sm leading-relaxed text-gray-600 dark:text-gray-400 sm:mt-3 sm:text-base">
            {{ t('srs.forgottenWords.description') }}
          </p>
          <RouterLink to="/srs" class="recall-action bg-gradient-to-r from-primary-500 to-secondary-500 text-white hover:shadow-lg hover:shadow-primary-500/25 focus-visible:outline-primary-500 mt-4 sm:mt-5">
            {{ t('srs.forgottenWords.review') }}
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M4 12h15m-5-5 5 5-5 5" /></svg>
          </RouterLink>
        </div>
        <div v-if="result" class="recall-deck">
          <span class="recall-sheet bg-white dark:bg-black border-primary-200 dark:border-white/10">
            <span aria-hidden="true" class="recall-ribbon"></span>
            <span class="recall-deck-total">{{ t('srs.forgottenWords.total', result.meta.total) }}</span>
            <span aria-hidden="true" class="recall-lines border-primary-200 dark:border-white/10"></span>
          </span>
        </div>
      </header>

      <section class="mt-5 sm:mt-7" :aria-label="t('srs.forgottenWords.title')" :aria-busy="status === 'loading'">
        <div v-if="status === 'loading'" role="status">
          <span class="sr-only">{{ t('srs.forgottenWords.loading') }}</span>
          <AppLoading />
        </div>
        <div v-else-if="status === 'error'" role="alert" data-seasonal-card class="recall-state relative rounded-2xl border bg-gradient-to-br from-white to-gray-50 dark:from-white/5 dark:to-white/[0.02] border-gray-200 dark:border-white/10">
          <p>{{ t('srs.forgottenWords.error') }}</p>
          <button type="button" class="mt-4 rounded-xl bg-primary-50 px-4 py-2 font-bold text-primary-700 dark:bg-white/10 dark:text-primary-200" @click="attempt++">{{ t('srs.retry') }}</button>
        </div>
        <div v-else-if="!result?.data.length" data-seasonal-card class="recall-state relative rounded-2xl border bg-gradient-to-br from-white to-gray-50 dark:from-white/5 dark:to-white/[0.02] border-gray-200 dark:border-white/10">
          <svg aria-hidden="true" viewBox="0 0 96 72" fill="none" class="mx-auto mb-4 w-24">
            <ellipse cx="48" cy="63" rx="39" ry="4" fill="currentColor" opacity=".09" />
            <g stroke="currentColor" stroke-width="2" stroke-linejoin="round">
              <path d="M6 15q22-6 42 5 19-11 42-5v42q-22-6-42 4-21-10-42-4z" fill="currentColor" fill-opacity=".16"/>
              <path d="M10 10q21-5 38 6 17-11 38-6v42q-21-5-38 6-17-11-38-6z" class="fill-white dark:fill-black"/>
              <path d="M48 16v42m-31-36q12-1 22 4m-22 5q12-1 22 4m-22 5q8-1 15 2m27-9q8-4 17-4" opacity=".52" stroke-linecap="round"/>
              <path d="M64 10l10-2v17l-5-2-5 5z" fill="currentColor"/>
            </g>
          </svg>
          <h2 class="text-lg font-bold text-gray-900 dark:text-white">{{ t('srs.forgottenWords.empty') }}</h2>
        </div>
        <ul v-else class="recall-grid">
          <li v-for="item in result.data" :key="item.vocabularyId" v-scroll-reveal.paint data-seasonal-card class="recall-card relative rounded-2xl border bg-gradient-to-br from-white to-gray-50 dark:from-white/5 dark:to-white/[0.02] border-gray-200 dark:border-white/10">
            <div class="px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
              <span class="recall-count">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 shrink-0"><path d="M4 5v5h5m-5 0a8 8 0 1 1 .7 6M12 8v4l3 2" /></svg>
                {{ t('srs.forgottenWords.misses', { n: item.forgottenCount }) }}
              </span>
              <h3 class="mt-3 text-2xl font-bold leading-tight tracking-tight">{{ item.word }}</h3>
              <p v-if="item.pronunciation" class="mt-1 text-sm italic text-gray-500 dark:text-gray-400">{{ item.pronunciation }}</p>
              <p class="mt-3 whitespace-pre-line text-base leading-relaxed text-gray-700 dark:text-gray-300">{{ item.meaning }}</p>
            </div>
            <div class="recall-card-foot border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 text-gray-600 dark:text-gray-400">
              <span class="inline-flex items-center gap-1.5">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4 shrink-0"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18" /></svg>
                {{ t('srs.forgottenWords.last') }}
              </span>
              <time :datetime="item.lastForgottenAt" class="font-semibold tabular-nums">{{ dateFormat.format(new Date(item.lastForgottenAt)) }}</time>
            </div>
          </li>
        </ul>
      </section>
      <Pagination v-if="result" :page="result.meta.page" :page-count="result.meta.pageCount" @page-change="page = $event" />
    </div>
  </div>
</template>

<style scoped>
.recall-page {
  --accent: var(--seasonal-accent, theme('colors.primary.600'));
  --highlight: var(--seasonal-highlight, theme('colors.secondary.400'));
  --ink: var(--seasonal-ink, theme('colors.primary.700'));
}
.dark .recall-page {
  --ink: var(--seasonal-ink, theme('colors.primary.200'));
}
.recall-cover {
  position: relative;
  isolation: isolate;
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1.5rem;
  padding: clamp(1.5rem, 4vw, 3rem) clamp(1.5rem, 6%, 4.5rem);
}
.recall-cover::before {
  content: '';
  position: absolute;
  inset: .75rem auto .75rem .65rem;
  width: 3px;
  border-inline: 1px solid var(--accent);
  opacity: .32;
}
.recall-action {
  display: inline-flex;
  align-items: center;
  gap: .7rem;
  min-height: 2.55rem;
  padding: .45rem 1rem;
  border-radius: .75rem;
  font-size: .875rem;
  font-weight: 700;
}
.recall-action:focus-visible { outline-style: solid; outline-width: 2px; outline-offset: 4px; }
.recall-deck {
  position: relative;
  isolation: isolate;
  width: clamp(8rem, 16vw, 12rem);
  margin-inline: 1.4rem;
}
.recall-sheet, .recall-deck::before, .recall-deck::after {
  border-radius: .85rem;
  border-width: 1px;
}
.recall-deck::before, .recall-deck::after { content: ''; position: absolute; inset: 0; z-index: -1; }
.recall-deck::before { transform: translate(-.7rem, .1rem) rotate(-13deg); @apply bg-secondary-100 border-secondary-200 dark:bg-secondary-900 dark:border-white/10; }
.recall-deck::after { transform: translate(-.35rem, .1rem) rotate(-6deg); @apply bg-primary-100 border-primary-200 dark:bg-primary-900 dark:border-white/10; }
.recall-sheet {
  position: relative;
  display: grid;
  align-content: end;
  gap: .7rem;
  min-height: 7rem;
  padding: 1.3rem;
  transform: rotate(4deg);
  color: var(--ink);
}
.recall-ribbon { position: absolute; top: -1px; right: 14%; width: .8rem; height: 1.5rem; background: var(--highlight); clip-path: polygon(0 0,100% 0,100% 100%,50% 78%,0 100%); }
.recall-deck-total { font-size: clamp(1.15rem, 2.3vw, 1.9rem); font-weight: 800; line-height: 1.15; overflow-wrap: anywhere; }
.recall-lines { width: 66%; height: .45rem; border-block-width: 1px; }
.recall-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr)); gap: 1rem; }
.recall-card { display: flex; flex-direction: column; min-width: 0; overflow: hidden; overflow-wrap: anywhere; }
.recall-count { display: inline-flex; align-items: center; gap: .4rem; font-size: .75rem; font-weight: 700; color: var(--ink); }
.recall-card-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: .25rem .6rem;
  margin-top: auto;
  padding: .75rem 1.25rem;
  border-top-width: 1px;
  font-size: .75rem;
}
.recall-state { padding: 2.75rem 1rem; text-align: center; color: var(--ink); }
@media (max-width: 639px) {
  .recall-cover { gap: 0 1rem; padding: 1.4rem 1.25rem 1.4rem 1.6rem; }
  .recall-intro { display: contents; }
  .recall-intro h1, .recall-intro p { grid-column: 1 / -1; }
  .recall-action { justify-self: start; }
  .recall-deck { width: auto; max-width: 6rem; margin: 1rem 0 0; }
  .recall-sheet { min-height: 0; padding: .45rem .75rem; border-radius: .4rem; }
  .recall-deck::before, .recall-deck::after { border-radius: .4rem; }
  .recall-deck-total { font-size: .875rem; }
  .recall-lines, .recall-ribbon { display: none; }
}
</style>
