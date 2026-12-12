<template>
  <VocabularyCollection :items="vocabularies" layout="list" v-slot="{ items }">
    <VocabularyCardWrapper
      v-for="vocab in items"
      :key="vocab.id"
      :item-id="`vocab-${vocab.id}`"
      :vocab-id="vocab.id"
      :initial-background-url="vocab.backgroundUrl"
      :initial-animated-background="vocab.animatedBackground"
      :immediate-if-visible="treeDetail"
      :class="{ 'tree-record': treeDetail }"
      class="group vocabulary-scroll-card"
    >
      <template #default="{ hasBackground }">
        <!-- Selection Checkbox -->
        <button
          v-if="!treeDetail"
          @click.stop="toggleSelection(vocab.id)"
          class="absolute -left-4 -top-4 z-20 flex h-8 w-8 items-center justify-center rounded-lg shadow-sm transition-all sm:-left-[2.375rem] sm:-top-[2.375rem] sm:h-7 sm:w-7"
          :class="[
            isSelected(vocab.id)
              ? 'bg-gradient-to-r from-primary-500 to-secondary-500 border-transparent'
              : 'bg-white dark:bg-black border border-gray-300 dark:border-white/20 opacity-100 hover:border-primary-500 dark:hover:border-primary-500',
          ]"
          :title="isSelected(vocab.id) ? 'Deselect' : 'Select'"
        >
          <svg
            v-if="isSelected(vocab.id)"
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="text-white"
          >
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </button>

        <div class="flex flex-col md:flex-row gap-4 items-start" :class="{ 'tree-record-grid': treeDetail }" :data-on-art="hasBackground || undefined">
          <!-- Media Display -->
          <div
            v-if="vocab.image || vocab.video"
            :class="{ 'tree-record-media': treeDetail }"
            class="w-full md:w-44 lg:w-52 h-40 rounded-xl overflow-hidden bg-black/5 dark:bg-white/5 flex-shrink-0 relative group"
          >
            <!-- Image Display (only if no video) -->
            <button
              v-if="vocab.image && !vocab.video"
              type="button"
              class="w-full h-full focus:outline-none focus:ring-2 focus:ring-primary-400"
              @click="
                emit('open-image', {
                  src: resolveImageSrc(vocab.image),
                  alt: vocab.word,
                })
              "
            >
              <img loading="lazy" decoding="async"
                :src="resolveImageSrc(vocab.image)"
                :alt="vocab.word"
                class="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
              />
            </button>

            <!-- Video Display (prioritized over image) -->
            <button
              v-else-if="vocab.video"
              type="button"
              class="w-full h-full focus:outline-none focus:ring-2 focus:ring-primary-400 relative overflow-hidden"
              @click="emit('open-video', { src: vocab.video, title: vocab.word })"
            >
              <img loading="lazy" decoding="async"
                v-if="getVideoThumbnail(vocab.video)"
                :src="getVideoThumbnail(vocab.video)"
                :alt="vocab.word"
                class="w-full h-full object-cover"
              />
              <div v-else class="absolute inset-0 bg-gradient-to-br from-gray-900 to-black"></div>
              <div
                class="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-all flex items-center justify-center"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  class="w-12 h-12 text-white opacity-80 group-hover:opacity-100 transition-opacity"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M5 3l14 9-14 9V3z"></path>
                </svg>
              </div>
            </button>
          </div>

          <!-- Keep the same image column when a word has no media. -->
          <div v-else-if="!treeDetail" class="h-40 w-full shrink-0 md:w-44 lg:w-52">
            <VocabularyMediaPlaceholder :has-background="hasBackground" />
          </div>

          <div class="flex-1 w-full min-w-0" :class="{ 'tree-record-content': treeDetail }">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-2" :class="{ 'tree-record-title': treeDetail }">
              <div class="min-w-0">
                <VocabularyWordSwitcher show-learning-status :source="vocab" :on-image="hasBackground" />
              </div>
              <span
                :class="{
                  'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400':
                    vocab.difficulty === 'easy',
                  'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400':
                    vocab.difficulty === 'medium',
                  'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400':
                    vocab.difficulty === 'hard',
                }"
                :data-tree-difficulty="treeDetail ? vocab.difficulty : undefined"
                :data-vocab-chip="vocab.difficulty"
                class="px-3 py-1 rounded-full text-xs font-semibold flex-shrink-0"
              >
                {{ t("vocabulary." + vocab.difficulty) }}
              </span>
            </div>

            <p
              class="mb-3"
              :class="hasBackground ? 'text-white/80' : 'text-gray-700 dark:text-gray-300'"
            >
              {{ displayedMeaning(vocab) }}
            </p>

            <blockquote v-if="treeDetail && vocab.example" class="tree-example">
              <p>{{ vocab.example }}</p>
              <p v-if="vocab.exampleTranslation">{{ vocab.exampleTranslation }}</p>
            </blockquote>
            <div v-if="showTabAssignment" class="mb-3" :class="{ 'tree-tab-assignment': treeDetail }">
              <VocabularyTabAssignButton
                :vocabulary-id="vocab.id"
                :tabs="tabs"
                :has-background="hasBackground"
                @manage-tabs="emit('manage-tabs', vocab)"
              />
            </div>
            <div class="flex flex-wrap gap-2 mb-3">
              <span
                v-for="category in vocab.categories"
                :key="category.id"
                class="px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1"
                :class="{ 'tree-category': treeDetail }"
                data-vocab-chip="category"
                :style="treeDetail ? { '--word-category': category.color, '--word-category-wash': category.color + '20' } : {
                  backgroundColor: 'var(--vocab-category-wash, ' + category.color + '20)',
                  color: 'var(--vocab-category-ink, ' + category.color + ')',
                }"
              >
                <component
                  :is="getIconComponent(category.icon)"
                  color="currentColor"
                  class="w-3 h-3"
                />
                <span>{{ category.name }}</span>
              </span>
              <span
                v-for="tag in vocab.tags"
                data-vocab-chip="tag"
                :key="tag"
                :class="{ 'tree-tag': treeDetail }"
                data-normal-role="chip" class="px-2 py-1 bg-purple-100 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 rounded-lg text-xs"
              >
                #{{ tag }}
              </span>
            </div>
          </div>

          <div :class="{ 'tree-record-actions': treeDetail }" class="flex w-full flex-wrap items-center justify-between gap-2 md:w-auto md:flex-col md:items-stretch md:gap-3">
            <div class="flex shrink-0 items-center gap-1 sm:gap-2">
              <VocabularyNote
                :id="vocab.id"
                :word="vocab.word"
                :note="vocab.note"
                @update="(n) => (vocab.note = n)"
              />
              <button
                @click="emit('toggle-pin', vocab.id)"
                :class="[
                  'p-2 rounded-lg transition-all text-xl',
                  vocab.isPinned
                    ? 'hover:bg-yellow-50 dark:hover:bg-yellow-900/20'
                    : 'hover:bg-primary-50 dark:hover:bg-primary-900/20',
                ]"
                :title="vocab.isPinned ? t('vocabulary.unpin') : t('vocabulary.pin')"
              >
                <span aria-hidden="true" :style="!vocab.isPinned ? 'filter: grayscale(1);' : ''">
                  📌
                </span>
              </button>
              <button
                @click="emit('toggle-favorite', vocab.id)"
                class="p-2 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 rounded-lg transition-all"
                :title="vocab.isFavorite ? t('vocabulary.unfavorite') : t('vocabulary.favorite')"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  :fill="vocab.isFavorite ? 'currentColor' : 'none'"
                  stroke="currentColor"
                  stroke-width="2"
                  :class="vocab.isFavorite ? 'text-yellow-500' : 'text-gray-400'"
                >
                  <polygon
                    points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
                  ></polygon>
                </svg>
              </button>
            </div>
            <div class="flex shrink-0 items-center gap-1 sm:gap-2">
              <button
                @click="emit('open-detail', vocab)"
                data-normal-role="control" class="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-all"
                title="View Details"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
              </button>
              <button
                data-vocabulary-edit @click="emit('open-edit', vocab)"
                class="p-2 text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-all"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>
              <button
                @click="emit('delete', vocab.id)"
                class="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path
                    d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"
                  ></path>
                </svg>
              </button>
            </div>
          </div>
        </div>
        <p v-if="treeDetail && vocab.createdAt" class="mt-3 text-xs" :class="hasBackground ? 'text-white/70' : 'text-gray-500 dark:text-gray-400'">
          {{ t("vocabulary.createdAt") }}: <time :datetime="vocab.createdAt">{{ formatDate(vocab.createdAt) }}</time>
        </p>
      </template>
    </VocabularyCardWrapper>
  </VocabularyCollection>
</template>

<script setup lang="ts">
import VocabularyCollection from '@/components/common/VocabularyCollection.vue'
import { displayedMeaning } from '@/views/Vocabulary/utils/synonyms';
import VocabularyWordSwitcher from "@/components/common/VocabularyWordSwitcher.vue";
import { resolveAssetUrl } from "@/utils/assetUrl";
import { defineAsyncComponent } from "vue";
import type { Vocabulary } from "../../../stores/vocabulary.store";
import { getIconComponent } from "../../../utils/iconRenderer";
import VocabularyTabAssignButton from "./VocabularyTabAssignButton.vue";
import VocabularyMediaPlaceholder from "./VocabularyMediaPlaceholder.vue";

const VocabularyNote = defineAsyncComponent(() => import("./VocabularyNote.vue"));
const VocabularyCardWrapper = defineAsyncComponent(
  () => import("../../../components/common/VocabularyCardWrapper.vue") as any,
);

const props = defineProps<{
  vocabularies: Vocabulary[];
  t: (key: string) => string;
  formatDate: (dateString: string) => string;
  selectedIds: string[];
  tabs: { id: string; name?: string; icon?: string | null; vocabularies?: { id: string }[] }[];
  showTabAssignment: boolean;
  treeDetail?: boolean;
}>();

const emit = defineEmits<{
  (e: "speak", word: string): void;
  (e: "toggle-pin", id: string): void;
  (e: "toggle-favorite", id: string): void;
  (e: "open-detail", vocab: Vocabulary): void;
  (e: "open-edit", vocab: Vocabulary): void;
  (e: "delete", id: string): void;
  (e: "open-image", payload: { src: string; alt: string }): void;
  (e: "open-video", payload: { src: string; title: string }): void;
  (e: "toggle-selection", id: string): void;
  (e: "manage-tabs", vocab: Vocabulary): void;
}>();

function isSelected(id: string): boolean {
  return props.selectedIds.includes(id);
}

function toggleSelection(id: string) {
  emit("toggle-selection", id);
}

const resolveImageSrc = (image: string) => {
  if (!image) return "";
  return image.startsWith("data:") ? image : resolveAssetUrl(image);
};

const getVideoThumbnail = (videoUrl: string) => {
  if (!videoUrl) return "";

  // YouTube URL
  if (videoUrl.includes("youtube.com/embed/")) {
    const videoId = videoUrl.split("youtube.com/embed/")[1]?.split("?")[0];
    if (videoId) return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
  }

  // Vimeo URL
  if (videoUrl.includes("vimeo.com")) {
    const videoId = videoUrl.split("vimeo.com/")[1]?.split("?")[0];
    if (videoId) return `https://vimeo.com/api/v2/video/${videoId}.json`;
  }

  return "";
};
</script>

<style scoped>
.tree-record { padding:clamp(.85rem,3.5cqi,1.45rem); min-width:0; border-color:var(--tree-line); box-shadow:none; }
body:not([data-seasonal-event='christmas']) .tree-record:not(:has([data-on-art])) { background:var(--tree-surface); }
.tree-record:hover { box-shadow:none; }
.tree-record :deep(button[title="Chọn nền"]), .tree-record :deep(button[title="Đổi nền"]) { opacity:1; }
.tree-record-grid { display:grid; grid-template-areas:"content" "media" "actions"; grid-template-columns:minmax(0,1fr); gap:0; align-items:start; }
.tree-record-content { grid-area:content; overflow-wrap:anywhere; }
.tree-record-title { flex-direction:column; align-items:flex-start; gap:.55rem; padding-right:2rem; margin-bottom:.75rem; }
.tree-record-content :deep([data-displayed-word]) { font-size:clamp(1.3rem,5.8cqi,2.15rem); line-height:1.16; letter-spacing:-.025em; }
.tree-record-media { grid-area:media; width:min(100%,26rem); height:auto; aspect-ratio:16/9; margin:.15rem 0 .85rem; }
.tree-example { border-inline-start:2px solid var(--tree-ink); margin:1rem 0; padding:.1rem .8rem; line-height:1.5; font-size:.92rem; }
.tree-example p + p { color:var(--tree-muted); margin-top:.16rem; font-size:.835rem; }
[data-on-art] .tree-example p + p { color:theme('colors.white'); }
.tree-record-actions { grid-area:actions; width:100%; flex-direction:row; justify-content:space-between; align-items:center; gap:.25rem .5rem; padding-top:.5rem; border-top:1px solid var(--tree-line); }
.tree-record-actions > div { flex-wrap:wrap; gap:.12rem; }
.tree-record-actions button { display:inline-grid; place-items:center; min-width:2.25rem; min-height:2.25rem; }
.tree-record-actions button:hover { background-color:var(--tree-wash); }
body:not([data-seasonal-event='christmas']) .tree-record-actions :is([title="View Details"], [data-vocabulary-edit]) { color:var(--tree-ink); }
.tree-category { color:var(--seasonal-ink,var(--word-category)); background-color:var(--event-hover,var(--word-category-wash)); }
body:not([data-seasonal-event='christmas']) .tree-record-grid:not([data-on-art]) .tree-tab-assignment :deep(button),
body:not([data-seasonal-event='christmas']) .tree-record-grid:not([data-on-art]) :deep([data-synonym-switch] button),
body:not([data-seasonal-event='christmas']) .tree-record-grid:not([data-on-art]) :deep([data-part-of-speech]),
body:not([data-seasonal-event='christmas']) .tree-record-grid:not([data-on-art]) :deep([data-synonym-speak]) { color:var(--tree-ink); border-color:var(--tree-line); background:var(--tree-wash); }
.tree-record :deep(button:focus-visible) { outline:2px solid var(--tree-ink); outline-offset:1px; }
@container wordreader (min-width:35rem) {
  .tree-record-grid:has(.tree-record-media) { grid-template-areas:"content media" "actions actions"; grid-template-columns:minmax(0,1fr) minmax(8rem,29%); column-gap:1rem; }
  .tree-record-grid:has(.tree-record-media) .tree-record-title { padding-right:0; }
  .tree-record-media { margin-top:2.1rem; aspect-ratio:4/3; }
}
@container wordreader (max-width:24rem) {
  .tree-record { padding:.8rem; }
  .tree-record-actions { justify-content:flex-start; }
  .tree-record-actions > div { gap:0; }
  .tree-record-actions button { min-width:2.4rem; min-height:2.55rem; }
}

.tree-record,.tree-record-title :deep([data-displayed-word]) { overflow-wrap:anywhere; }
.tree-record-grid :is(.tree-category,.tree-tag) { max-width:100%; overflow-wrap:anywhere; }
.tree-record-grid :is(.tree-category,.tree-tag) svg { flex:none; }
.tree-record-grid .tree-category { padding:.375rem .625rem; }
.tree-record-actions > div { min-width:0; }
.tree-record-actions { row-gap:.45rem; }
[data-seasonal-event]:not([data-seasonal-event='christmas']) .tree-record :is([data-tree-difficulty],.tree-category,.tree-tag) {
  color:var(--record-chip-ink,var(--tree-ink));
  background-color:var(--record-chip-wash,var(--tree-wash));
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--record-chip-ink,var(--tree-ink)) 45%,transparent);
}
.tree-record [data-tree-difficulty] { --record-chip-ink:var(--tree-count-ink); --record-chip-wash:var(--tree-count-wash); }
.tree-record .tree-category { --record-chip-ink:var(--tree-branch-ink); --record-chip-wash:var(--tree-branch-wash); }
.tree-record .tree-tag { --record-chip-ink:var(--tree-meta-ink); --record-chip-wash:var(--tree-meta-wash); }
[data-seasonal-event]:not([data-seasonal-event='christmas']) .tree-record [data-on-art] :is([data-tree-difficulty],.tree-category,.tree-tag) {
  background-color:var(--tree-surface);
}
.tree-record-grid :deep([data-synonym-switch]) { max-width:100%; flex-wrap:wrap; }
@container wordreader (max-width:24rem) {
  .tree-record-actions button { min-width:2.75rem; min-height:2.75rem; }
  .tree-record-actions > div { flex-shrink:1; }
}
</style>
