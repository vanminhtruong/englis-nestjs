<template>
  <div
    ref="tabs"
    class="flex shrink-0 gap-1.5 overflow-x-auto scrollbar-hide border-b border-gray-200 dark:border-white/10 bg-gray-100 dark:bg-white/5 p-2.5 cursor-grab active:cursor-grabbing select-none"
    @mousedown="startDrag" @mousemove="drag" @mouseup="stopDrag" @mouseleave="stopDrag"
  >
    <button
      v-for="cat in categories" :key="cat.value" type="button" :title="cat.label" :aria-label="cat.label"
      :aria-pressed="category === cat.value"
      data-seasonal-tab
      class="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors"
      :class="category === cat.value
        ? 'bg-gradient-to-r from-primary-500 to-secondary-500 text-white shadow-lg shadow-primary-500/25'
        : 'bg-white dark:bg-white/10 text-gray-700 dark:text-white/80 hover:bg-gray-50 dark:hover:bg-white/20 border border-gray-200 dark:border-white/10'"
      @click="chooseCategory(cat.value)"
    >
      {{ cat.icon }}<template v-if="!iconsOnly"> {{ cat.label }}</template>
    </button>
  </div>

  <div
    ref="scroller"
    class="preset-background-scroll min-h-0 max-h-[35dvh] overflow-y-auto overscroll-contain p-2.5 scrollbar-thin"
    :class="{ 'h-[35dvh]': pageCount > 1 }"
    :aria-busy="loading"
  >
    <AppLoading v-if="loading" compact role="status" :aria-label="t('common.loading')" />
    <div v-else-if="failed" class="py-5 text-center text-xs text-black/60 dark:text-white/60" role="alert">
      <p>{{ t("background.loadPresetsFailed") }}</p>
      <button type="button" class="mt-2 rounded-lg bg-primary-500/10 px-3 py-2 font-semibold text-primary-700 dark:text-primary-200" @click="loadPage(page)">
        {{ t("background.retryLoad") }}
      </button>
    </div>
    <p v-else-if="!items.length" class="py-6 text-center text-sm text-black/50 dark:text-white/50">
      {{ t("background.noBackgrounds") }}
    </p>
    <div v-else class="grid grid-cols-3 gap-2">
      <button
        v-for="bg in items" :key="bg.id" type="button" :disabled="disabled"
        :title="bg.name" :aria-label="bg.name" :aria-pressed="selected === normalizePresetUrl(bg.url)"
        class="group relative aspect-[4/3] overflow-hidden rounded-lg border-2 bg-black/5 transition-colors dark:bg-white/5"
        :class="selected === normalizePresetUrl(bg.url) ? 'border-primary-500' : 'border-transparent hover:border-primary-500/40'"
        @click="emit('select', bg.url)"
      >
        <img
          :src="resolveAssetUrl(bg.previewUrl || bg.url)" alt=""
          class="block h-full w-full object-cover" loading="lazy" decoding="async" width="360" height="270"
          @error="fallbackImage($event, bg.url)"
        />
        <span class="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/60 to-transparent px-1.5 pb-1 pt-3 text-left text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          {{ bg.icon }} {{ bg.name }}
        </span>
        <span
          v-if="selected === normalizePresetUrl(bg.url)" aria-hidden="true"
          class="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-gradient-to-r from-primary-500 to-secondary-500 text-xs font-bold text-white"
        >✓</span>
      </button>
    </div>
  </div>
  <Pagination class="shrink-0" compact :page="page" :page-count="pageCount" @page-change="loadPage" />
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useBackgroundPage } from "@/composables/useBackgroundPage";
import api from "@/services/api.service";
import { normalizePresetUrl, resolveAssetUrl } from "@/utils/assetUrl";
import AppLoading from "../AppLoading.vue";
import Pagination from "../Pagination.vue";

const props = defineProps<{ selectedUrl?: string | null; iconsOnly?: boolean; disabled?: boolean }>();
const emit = defineEmits<{ select: [url: string] }>();
const { t } = useI18n();
const selected = computed(() => normalizePresetUrl(props.selectedUrl));
const category = ref("all");
const availableCategories = ref<{ value: string; label: string; icon: string }[]>([]);
const categories = computed(() => [{ value: "all", label: t("background.allPresets"), icon: "🌟" }, ...availableCategories.value]);
const { items, page, pageCount, loading, failed, scroller, loadPage } = useBackgroundPage(
  async (target, signal) => (await api.background.getPage(target, category.value, signal)).data,
);

onMounted(async () => {
  void loadPage();
  try {
    const { data } = await api.background.getCategories();
    availableCategories.value = data.filter((item) => item.value !== "all");
  } catch {
    // The All tab remains usable if the categories request fails.
  }
});
watch(category, () => {
  pageCount.value = 1;
  void loadPage();
});

const tabs = ref<HTMLElement | null>(null);
let dragFrom: { x: number; left: number } | undefined;
let dragged = false;
function startDrag(event: MouseEvent) {
  if (event.button !== 0 || !tabs.value) return;
  dragged = false;
  dragFrom = { x: event.clientX, left: tabs.value.scrollLeft };
}
function drag(event: MouseEvent) {
  if (!dragFrom || !tabs.value) return;
  const offset = event.clientX - dragFrom.x;
  if (!dragged && Math.abs(offset) <= 5) return;
  dragged = true;
  tabs.value.scrollLeft = dragFrom.left - offset;
}
function stopDrag() { dragFrom = undefined; }
function chooseCategory(value: string) {
  if (!dragged) category.value = value;
  dragged = false;
}
function fallbackImage(event: Event, url: string) {
  const image = event.currentTarget as HTMLImageElement;
  const original = resolveAssetUrl(url);
  if (image.getAttribute("src") !== original) image.src = original;
  else image.style.visibility = "hidden";
}
</script>

<style scoped>
.preset-background-scroll { contain: layout paint; }
</style>
