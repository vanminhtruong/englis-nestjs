<template>
  <div v-scroll-reveal="!compact"
    v-if="pageCount > 1"
    class="w-full flex items-center justify-center"
    :class="compact ? 'mt-1' : 'mt-8'"
  >
    <nav class="vocab-pager" :class="{ 'vocab-pager--compact': compact, 'vocab-pager--simple': simple }" :aria-label="label || 'Pagination'">
      <!-- First Page -->
      <button v-if="!simple && !hideEdges"
        class="vocab-pager__button" type="button"
        @click="goToPage(1)"
        :disabled="page === 1"
        aria-label="First page"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="11 17 6 12 11 7"></polyline>
          <polyline points="18 17 13 12 18 7"></polyline>
        </svg>
      </button>

      <!-- Previous Page -->
      <button
        class="vocab-pager__button" type="button"
        @click="goToPage(page - 1)"
        :disabled="page === 1"
        :aria-label="previousLabel || 'Previous page'"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>

      <!-- Pages -->
      <span v-if="simple" class="vocab-pager__counter" aria-hidden="true">{{ page }} / {{ pageCount }}</span>
      <div v-else class="vocab-pager__pages">
        <button
          v-for="p in visiblePages"
          :key="'page-' + p"
          @click="goToPage(p)"
          class="vocab-pager__button"
          type="button"
          :aria-current="p === page ? 'page' : undefined"
        >
          {{ p }}
        </button>
      </div>

      <!-- Next Page -->
      <button
        class="vocab-pager__button" type="button"
        @click="goToPage(page + 1)"
        :disabled="page === pageCount"
        :aria-label="nextLabel || 'Next page'"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </button>

      <!-- Last Page -->
      <button v-if="!simple && !hideEdges"
        class="vocab-pager__button" type="button"
        @click="goToPage(pageCount)"
        :disabled="page === pageCount"
        aria-label="Last page"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="13 17 18 12 13 7"></polyline>
          <polyline points="6 17 11 12 6 7"></polyline>
        </svg>
      </button>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  page: number;
  pageCount: number;
  compact?: boolean;
  simple?: boolean;
  hideEdges?: boolean;
  label?: string;
  previousLabel?: string;
  nextLabel?: string;
}>();

const emit = defineEmits<{
  "update:page": [page: number];
  "page-change": [page: number];
}>();

function goToPage(p: number) {
  const target = Math.min(Math.max(1, p), props.pageCount);
  if (target !== props.page) {
    emit("update:page", target);
    emit("page-change", target);
  }
}

const visiblePages = computed(() => {
  const total = props.pageCount;
  const current = props.page;

  // Sliding window with max 3 pages
  const range: number[] = [];
  const maxVisible = 3;

  if (total <= maxVisible) {
    // Show all pages if total is 3 or less
    for (let i = 1; i <= total; i++) {
      range.push(i);
    }
  } else {
    // Calculate sliding window
    let start = current - 1;
    let end = current + 1;

    // Adjust start to ensure we show 3 pages
    if (start < 1) {
      start = 1;
      end = Math.min(3, total);
    } else if (end > total) {
      end = total;
      start = Math.max(1, total - 2);
    }

    for (let i = start; i <= end; i++) {
      range.push(i);
    }
  }

  return range;
});
</script>

<style scoped>
/* A floating page marker; no enclosing panel, surface, or border. */
.vocab-pager {
  --pager-accent: var(--seasonal-accent, theme('colors.primary.700'));
  --pager-glint: var(--seasonal-highlight, theme('colors.secondary.500'));
  --pager-ink: theme('colors.slate.700');
  --pager-quiet: theme('colors.slate.500');
  --pager-stone: theme('colors.primary.900');
  --pager-stone-ink: theme('colors.white');
  --pager-gap: 0.1875rem;
  display: inline-flex;
  align-items: center;
  max-inline-size: 100%;
  gap: var(--pager-gap);
  padding-block: 0.25rem 0.625rem;
  padding-inline: 0.125rem;
  color: var(--pager-ink);
}

.dark .vocab-pager {
  --pager-ink: theme('colors.slate.200');
  --pager-quiet: theme('colors.slate.400');
}

.vocab-pager__pages {
  position: relative;
  display: flex;
  align-items: center;
  min-inline-size: 0;
  gap: var(--pager-gap);
  margin-inline: 0.375rem;
}

.vocab-pager__pages::after {
  position: absolute;
  inset: auto 0 -0.25rem;
  block-size: 1px;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--pager-accent) 52%, transparent), transparent);
  pointer-events: none;
  content: '';
}

.vocab-pager__button {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 1 auto;
  inline-size: 2.125rem;
  min-inline-size: 0;
  block-size: 2.5rem;
  padding-inline: 0.125rem;
  border-radius: 0.375rem;
  color: inherit;
  font-size: 0.875rem;
  font-weight: 680;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  transition: color 150ms ease, background-color 150ms ease;
}

.vocab-pager > .vocab-pager__button {
  inline-size: 1.875rem;
  color: var(--pager-quiet);
}

.vocab-pager__button svg {
  inline-size: 1rem;
  block-size: 1rem;
  flex: none;
}

.vocab-pager__button:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

.vocab-pager__button:focus-visible {
  z-index: 1;
  outline: 2px solid var(--pager-accent);
  outline-offset: 1px;
}

.dark .vocab-pager__button:focus-visible {
  outline-color: var(--pager-glint);
}

@media (hover: hover) {
  .vocab-pager__button:not(:disabled):not([aria-current]):hover {
    color: var(--pager-ink);
    background-color: color-mix(in srgb, var(--pager-accent) 12%, transparent);
  }
}

.vocab-pager__button[aria-current='page'] {
  color: var(--pager-stone-ink);
  font-weight: 800;
}

.vocab-pager__button[aria-current='page']::before {
  position: absolute;
  inset: 50% auto auto 50%;
  z-index: -1;
  inline-size: 1.625rem;
  block-size: 1.625rem;
  border: 1px solid color-mix(in srgb, var(--pager-glint) 72%, var(--pager-stone));
  border-radius: 0.3rem;
  background: linear-gradient(145deg, color-mix(in srgb, var(--pager-glint) 34%, var(--pager-stone)), var(--pager-stone) 64%);
  box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--pager-stone-ink) 9%, transparent),
              0 0 12px color-mix(in srgb, var(--pager-accent) 38%, transparent);
  transform: translate(-50%, -50%) rotate(45deg);
  pointer-events: none;
  content: '';
}

.vocab-pager__button[aria-current='page']::after {
  position: absolute;
  inset: auto auto -0.3125rem 50%;
  z-index: 1;
  inline-size: 0.375rem;
  block-size: 0.125rem;
  border-radius: 9999px;
  background: var(--pager-glint);
  transform: translateX(-50%);
  pointer-events: none;
  content: '';
}

@media (min-width: 390px) {
  .vocab-pager { --pager-gap: 0.375rem; }
  .vocab-pager__pages { margin-inline: 0.5rem; }
  .vocab-pager__button { inline-size: 2.75rem; block-size: 2.75rem; }
  .vocab-pager > .vocab-pager__button { inline-size: 2.25rem; }
  .vocab-pager__button[aria-current='page']::before { inline-size: 1.8rem; block-size: 1.8rem; }
}

.vocab-pager--compact { --pager-gap: 0.1875rem; padding-block-start: 0; }
.vocab-pager--compact .vocab-pager__pages { margin-inline: 0.25rem; }
.vocab-pager--compact .vocab-pager__button { inline-size: 2rem; block-size: 2rem; }
.vocab-pager--compact .vocab-pager__button[aria-current='page']::before { inline-size: 1.375rem; block-size: 1.375rem; }

.vocab-pager--simple { padding-block:0; }
.vocab-pager--simple .vocab-pager__button { inline-size:2.25rem; block-size:2.25rem; }
.vocab-pager__counter { min-inline-size:2.25rem; text-align:center; font-size:.75rem; font-variant-numeric:tabular-nums; }

@media (prefers-reduced-motion: reduce) {
  .vocab-pager__button { transition: none; }
}

@media (forced-colors: active) {
  .vocab-pager__button[aria-current='page'] { outline: 1px solid Highlight; }
}
</style>
