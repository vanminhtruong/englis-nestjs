<template>
  <div class="vocabulary-page min-h-screen bg-white dark:bg-black px-3 py-4 sm:p-4 md:p-8">
    <div class="max-w-7xl mx-auto">
      <div class="mb-8">
        <VocabularyHeader v-scroll-reveal
          :title="t('vocabulary.title')"
          :layout-mode="vocabularyState.layoutMode"
          :is-persisting-layout="vocabularyState.isPersistingLayout"
          @change:layout="vocabularyLayoutHandle.handleLayoutModeChange"
        />

        <div v-scroll-reveal class="mb-6">
          <VocabularyAppTabs
            :tabs="tabHandle.tabs.value"
            :active-tab-id="tabHandle.activeTabId.value"
            :is-all-tab-hidden="tabHandle.isAllTabHidden.value"
            @select="tabHandle.handleTabSelect"
            @select-hidden="tabHandle.handleHiddenTabSelect"
            @create="tabHandle.handleCreateTab"
            @edit="tabHandle.handleEditTab"
            @delete="tabHandle.handleDeleteTab"
            @update:is-all-tab-hidden="tabHandle.handleAllTabToggle"
          />
        </div>

        <div v-scroll-reveal
          ref="controlsRef"
          class="vocabulary-controls"
          :data-controls-above="stickyButton.controlsAbove.value || undefined"
        >
          <VocabularyControls
            :search="vocabularyState.filter.search"
            :labels="{
              searchPlaceholder: t('vocabulary.search'),
              addNew: t('vocabulary.addNew'),
            }"
            @update:search="(value: string) => (vocabularyState.filter.search = value)"
            @create="vocabularyState.openCreateModal"
          />

          <VocabularyAdvancedFilters
            :results-motion-target="resultsMotionTarget"
            :selected-categories="vocabularyState.filter.categoryIds || []"
            :selected-tags="vocabularyState.filter.tags || []"
            :current-difficulty="vocabularyState.filter.difficulty"
            :current-pos="vocabularyState.filter.partOfSpeech || 'all'"
            @update:pos="vocabularyState.filter.partOfSpeech = $event"
            :labels="{
              advancedFilters: t('vocabulary.advancedFilters'),
              categories: t('vocabulary.categories'),
              tags: t('vocabulary.tags'),
              difficulty: t('vocabulary.difficulty'),
              clear: t('vocabulary.clear'),
              clearAll: t('vocabulary.clearAll'),
              activeFilters: t('vocabulary.activeFilters'),
              noCategories: t('vocabulary.noCategories'),
              noTags: t('vocabulary.noTags'),
              chooseCategories: t('vocabulary.chooseCategoriesFilter'),
              chooseTags: t('vocabulary.chooseTagsFilter'),
              searchCategories: t('vocabulary.searchCategoriesFilter'),
              searchTags: t('vocabulary.searchTagsFilter'),
              noMatchingOptions: t('vocabulary.noMatchingFilterOptions'),
              selectedOnly: t('vocabulary.filterSelectedOnly'),
              categorySelectionSummary: t('vocabulary.filterSelectionCount', { count: (vocabularyState.filter.categoryIds || []).length }),
              tagSelectionSummary: t('vocabulary.filterSelectionCount', { count: (vocabularyState.filter.tags || []).length }),
              all: t('vocabulary.all'),
              easy: t('vocabulary.easy'),
              medium: t('vocabulary.medium'),
              hard: t('vocabulary.hard'),
            }"
            @update:selected-categories="advancedFilterHandle.handleCategoryFilterChange"
            @update:selected-tags="advancedFilterHandle.handleTagFilterChange"
            @set-difficulty="vocabularyState.setDifficultyFilter"
          />
        </div>
      </div>

      <div ref="resultsMotionTarget" data-vocabulary-results-motion>
      <AppLoading v-if="vocabularyState.store.loading" />

      <div v-scroll-reveal v-else-if="vocabularyState.filteredVocabularies.length === 0" class="text-center py-12">
        <div class="text-5xl sm:text-6xl mb-4">📚</div>
        <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          {{ t("vocabulary.noVocabulary") }}
        </h3>
        <p class="text-gray-600 dark:text-gray-400 mb-6">
          {{ t("vocabulary.addFirstVocabulary") }}
        </p>
        <button
          @click="vocabularyState.openCreateModal"
          class="px-6 py-3 bg-gradient-to-r from-primary-500 to-secondary-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary-500/25 transition-all"
        >
          {{ t("vocabulary.addNew") }}
        </button>
      </div>

      <component
        :is="vocabularyState.layoutMode === 'grid' ? VocabularyGrid : VocabularyList"
        v-else-if="vocabularyState.layoutMode !== 'tree'"
        :vocabularies="vocabularyState.filteredVocabularies"
        v-bind="cardProps" v-on="cardActions"
      />
      <VocabularyTree
        v-if="vocabularyState.layoutMode === 'tree'"
        v-show="!vocabularyState.store.loading && vocabularyState.filteredVocabularies.length > 0"
        v-model:grouping="treeGrouping"
        :diagram="vocabularyLayoutHandle.diagram.value"
        :diagram-busy="vocabularyLayoutHandle.diagramBusy.value"
        @change-diagram="vocabularyLayoutHandle.changeDiagram"
        :vocabularies="vocabularyState.filteredVocabularies"
        :category-ids="vocabularyState.filter.categoryIds ?? []"
        :result-scope="treeScope"
        :selected-ids="selectionHandle.selectedVocabularyIds.value"
        @select-branch="selectionHandle.toggleGroup"
        v-slot="{ words }"
      >
        <VocabularyList tree-detail :vocabularies="words" v-bind="cardProps" v-on="cardActions" />
      </VocabularyTree>

      <Pagination
        v-if="
          vocabularyState.filteredVocabularies.length > 0 && vocabularyState.store.pageCount > 1
        "
        :page="vocabularyState.store.page"
        :page-count="vocabularyState.store.pageCount"
        @update:page="vocabularyFilterHandle.handlePageChange"
        @page-change="vocabularyFilterHandle.handlePageChange"
      />
      </div>
    </div>

    <!-- Sticky Add Button -->
  <Teleport defer to="#app-floating-actions">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <button
        v-if="stickyButton.showStickyAddButton.value"
        type="button"
        data-seasonal-primary
        :aria-label="t('vocabulary.addNew')"
        @click="vocabularyState.openCreateModal"
        class="app-floating-action app-floating-action--left fixed bottom-6 left-6 md:bottom-8 md:left-8 z-[45] justify-center min-h-12 min-w-12 px-3 md:px-6 py-3 bg-gradient-to-r from-primary-500 to-secondary-500 text-white font-bold rounded-full shadow-2xl hover:shadow-primary-500/50 hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
      >
        <SeasonalActionIcon kind="add">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 4v16m8-8H4"
            />
          </svg>
        </SeasonalActionIcon>
        <span class="hidden md:inline">{{ t("vocabulary.addNew") }}</span>
      </button>
    </Transition>
  </Teleport>

    <div id="vocabulary-tree-reader-host"></div>
    <VocabularyModal
      :show="vocabularyState.showModal"
      :isEditing="vocabularyState.isEditing"
      :form="vocabularyState.form"
      :editing-id="vocabularyState.editingId"
      :busy="vocabularyHandle.saving.value"
      :t="t"
      @submit="vocabularyHandle.handleSubmit"
      @close="vocabularyState.closeModal"
    />

    <VocabularyDetailModal
      :show="vocabularyState.showDetailModal"
      :vocabulary="vocabularyState.selectedVocabulary"
      @close="vocabularyState.closeDetailModal"
      @edit="vocabularyState.handleEditFromDetail"
      @open-image="mediaPreview.openImagePreview"
    />

    <VocabularyImageViewer
      :visible="mediaPreview.imagePreview.visible"
      :src="mediaPreview.imagePreview.src"
      :alt="mediaPreview.imagePreview.alt"
      :title="mediaPreview.imagePreview.title"
      @close="mediaPreview.closeImagePreview"
    />

    <VideoZoomModal
      :visible="mediaPreview.videoPreview.visible"
      :src="mediaPreview.videoPreview.src"
      :title="mediaPreview.videoPreview.title"
      @close="mediaPreview.closeVideoPreview"
    />

    <VocabularyTabManagerModal
      :show="tabHandle.showTabManagerModal.value"
      :vocabulary="tabHandle.selectedVocabForTabs.value"
      :title="t('vocabulary.manageTabs')"
      @close="tabHandle.closeTabManager"
      @saved="tabHandle.handleTabSaved"
    />

    <TabNameModal
      :show="tabHandle.showTabNameModal.value"
      :is-editing="tabHandle.isEditingTab.value"
      :initial-name="tabHandle.editingTabName.value"
      :initial-icon="tabHandle.editingTabIcon.value"
      :saving="tabHandle.isSavingTab.value"
      @close="tabHandle.closeTabNameModal"
      @submit="tabHandle.handleTabNameSubmit"
    />

    <VocabularyBulkActionBar
      :selected-count="selectionHandle.selectedVocabularyIds.value.length"
      :is-all-selected="selectionHandle.isAllVocabulariesSelected.value"
      :is-deleting="isDeletingSelected"
      @add-to-tab="selectionHandle.openBulkAddToTab"
      @delete-selected="handleDeleteSelected"
      @toggle-select-all="selectionHandle.toggleSelectAll"
      @clear-selection="selectionHandle.clearSelection"
    />

    <BulkAddToTabModal
      :show="selectionHandle.showBulkAddToTabModal.value"
      :vocabulary-ids="selectionHandle.selectedVocabularyIds.value"
      @close="selectionHandle.showBulkAddToTabModal.value = false"
      @saved="advancedFilterHandle.handleBulkAddSaved"
    />
  </div>
</template>

<script setup lang="ts">
import AppLoading from '../../components/AppLoading.vue';
import { computed, defineAsyncComponent, proxyRefs, ref } from "vue";
import SeasonalActionIcon from "../../components/common/SeasonalActionIcon.vue";
import { useToast } from "../../composables/useToast";
import { vocabularyService } from "./service/vocabulary.service";
import { useI18n } from "vue-i18n";
import { useVocabularyState } from "./composable/manager-state/useVocabularyState";
import { useVocabularyHandle } from "./composable/manager-handle/useVocabularyHandle";
import { useVocabularyMount } from "./composable/manager-mount/useVocabularyMount";
import { useVocabularyFilterHandle } from "./composable/manager-handle/useVocabularyFilterHandle";
import { useVocabularyLayoutHandle } from "./composable/manager-handle/useVocabularyLayoutHandle";
import { useMediaPreview } from "./composable/manager-handle/useMediaPreview";
import { useVocabularySelection } from "./composable/manager-handle/useVocabularySelection";
import { useVocabularyTabHandle } from "./composable/manager-handle/useVocabularyTabHandle";
import { useStickyButtonObserver } from "./composable/manager-handle/useStickyButtonObserver";
import { useDateFormat } from "./composable/utils/useDateFormat";
import { useVocabularyAdvancedFilterHandle } from "./composable/manager-handle/useVocabularyAdvancedFilterHandle";
import enLang from "./language/en";
import viLang from "./language/vi";
import koLang from "./language/ko";
import zhCNLang from "./language/zh-CN";

import type { TreeMode } from './utils/vocabularyTree';
const VocabularyTree = defineAsyncComponent(() => import('./component/VocabularyTree.vue'));
const treeGrouping = ref<TreeMode>('auto');

const VocabularyHeader = defineAsyncComponent(
  () => import("./component/VocabularyHeader.vue") as any,
);
const VocabularyControls = defineAsyncComponent(
  () => import("./component/VocabularyControls.vue") as any,
);
const VocabularyGrid = defineAsyncComponent(() => import("./component/VocabularyGrid.vue") as any);
const VocabularyList = defineAsyncComponent(() => import("./component/VocabularyList.vue") as any);
const VocabularyModal = defineAsyncComponent(
  () => import("./component/VocabularyModal.vue") as any,
);
const VocabularyDetailModal = defineAsyncComponent(
  () => import("../../components/VocabularyDetailModal.vue") as any,
);
const VocabularyImageViewer = defineAsyncComponent(
  () => import("../../components/common/VocabularyImageViewer.vue") as any,
);
const VideoZoomModal = defineAsyncComponent(
  () => import("../../components/common/VideoZoomModal.vue") as any,
);
const Pagination = defineAsyncComponent(() => import("../../components/Pagination.vue") as any);
const VocabularyAppTabs = defineAsyncComponent(
  () => import("./component/VocabularyAppTabs.vue") as any,
);
const VocabularyTabManagerModal = defineAsyncComponent(
  () => import("./component/VocabularyTabManagerModal.vue") as any,
);
const TabNameModal = defineAsyncComponent(() => import("./component/TabNameModal.vue") as any);
const VocabularyBulkActionBar = defineAsyncComponent(
  () => import("./component/VocabularyBulkActionBar.vue") as any,
);
const BulkAddToTabModal = defineAsyncComponent(
  () => import("./component/BulkAddToTabModal.vue") as any,
);
const VocabularyAdvancedFilters = defineAsyncComponent(
  () => import("./component/VocabularyAdvancedFilters.vue") as any,
);

const { t, locale, mergeLocaleMessage } = useI18n();

mergeLocaleMessage("en", { vocabulary: enLang });
mergeLocaleMessage("vi", { vocabulary: viLang });
mergeLocaleMessage("ko", { vocabulary: koLang });
mergeLocaleMessage("zh-CN", { vocabulary: zhCNLang });

const vocabularyStateStore = useVocabularyState();
const vocabularyState = proxyRefs(vocabularyStateStore);

const vocabularyFilterHandle = useVocabularyFilterHandle(
  vocabularyStateStore.filter,
  vocabularyStateStore.store,
);

const vocabularyHandle = useVocabularyHandle(
  vocabularyStateStore.form,
  vocabularyStateStore.isEditing,
  vocabularyStateStore.editingId,
  vocabularyStateStore.closeModal,
  vocabularyStateStore.filter,
  vocabularyFilterHandle.resetAfterCreate,
);

const vocabularyLayoutHandle = useVocabularyLayoutHandle(
  vocabularyStateStore.layoutMode,
  vocabularyStateStore.store,
  vocabularyStateStore.isPersistingLayout,
  vocabularyFilterHandle.handlePageChange,
);

// Media Preview
const mediaPreview = useMediaPreview();

// Date Formatting
const dateFormat = useDateFormat(locale);

// Sticky Button Observer
const controlsRef = ref<HTMLElement | null>(null);
const resultsMotionTarget = ref<HTMLElement | null>(null);
const stickyButton = useStickyButtonObserver(controlsRef);

// Tab Management
const tabHandle = useVocabularyTabHandle(
  vocabularyStateStore.filter as any,
  vocabularyFilterHandle.handlePageChange,
  () => vocabularyStateStore.store.page,
);

// Selection Management
const selectionHandle = useVocabularySelection(vocabularyStateStore.filteredVocabularies);

const treeScope = computed(() => JSON.stringify([vocabularyState.store.page, vocabularyState.filter]));
const cardProps = computed(() => ({
  t, formatDate: dateFormat.formatDate, selectedIds: selectionHandle.selectedVocabularyIds.value,
  tabs: tabHandle.tabs.value, showTabAssignment: tabHandle.activeTabId.value === null,
}));
const cardActions = {
  speak: vocabularyHandle.handleSpeak,
  'toggle-pin': vocabularyHandle.handleTogglePin,
  'toggle-favorite': vocabularyHandle.handleToggleFavorite,
  'open-detail': vocabularyState.openDetailModal,
  'open-edit': vocabularyState.openEditModal,
  delete: vocabularyHandle.handleDelete,
  'open-image': mediaPreview.openImagePreview,
  'open-video': mediaPreview.openVideoPreview,
  'toggle-selection': selectionHandle.toggleVocabularySelection,
  'manage-tabs': tabHandle.openTabManager,
};

// Advanced Filter Handle (includes category, tag filters, bulk add, etc.)
const advancedFilterHandle = useVocabularyAdvancedFilterHandle(
  vocabularyStateStore.filter,
  vocabularyStateStore.store,
  tabHandle,
  selectionHandle,
  vocabularyFilterHandle,
);

const { confirm, showSuccess, showError } = useToast();
const isDeletingSelected = ref(false);

function handleDeleteSelected() {
  if (isDeletingSelected.value) return;
  const ids = [...new Set(selectionHandle.selectedVocabularyIds.value)];
  if (!ids.length) return;
  const message = t("vocabulary.bulkDeleteConfirm", { count: ids.length });

  confirm(
    message,
    async () => {
      if (isDeletingSelected.value) return;
      isDeletingSelected.value = true;
      try {
        const { deletedIds, failedIds } = await vocabularyService.deleteSelectedVocabularies(ids);
        const completed = new Set(deletedIds);
        selectionHandle.selectedVocabularyIds.value =
          selectionHandle.selectedVocabularyIds.value.filter((id) => !completed.has(id));
        if (deletedIds.length)
          showSuccess(t("vocabulary.bulkDeleteSuccess", { count: deletedIds.length }));
        if (failedIds.length)
          showError(t("vocabulary.bulkDeletePartialError", { count: failedIds.length }));
      } catch (error) {
        console.error("Bulk vocabulary deletion failed:", error);
        showError(t("vocabulary.bulkDeleteRefreshError"));
      } finally {
        isDeletingSelected.value = false;
      }
    },
    { label: t("vocabulary.delete"), type: "error" },
  );
}

// Mount with tab loading
useVocabularyMount({
  onMounted: () => tabHandle.loadTabs(),
});
</script>

<style scoped>
/* Keep the static HUD surfaces independent from the moving results. Promote the
   small, already-composed toolbar and disclosure toggle only while nearby;
   never promote the entire vocabulary list. All masks, snow and gradients
   remain intact, including the decorations extending beyond the frame. */
:global([data-seasonal-event] .vocabulary-page .vocabulary-controls:not([data-controls-above]) :is(.filter-frame, .hud-filter-toggle)) {
  transform: translateZ(0);
}
:global([data-seasonal-event] .vocabulary-page .vocabulary-controls :is(.filter-panel__bg,.hud-bevel,.filter-panel,.hud-inlay,.add-button__edge,.add-button__bg)) {
  contain: layout paint;
}
:global([data-seasonal-event] .vocabulary-page .vocabulary-controls :is(.filter-panel__bg,.filters-content)) {
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
}

/* The sticky action already tracks when the filter row is behind the header. */
:global([data-seasonal-event] .vocabulary-page [data-controls-above] :is(.filter-panel__bg, .filters-content)) {
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
}

/* Preserve the hover states and motion without interpolating shadows or colors
   on each frame as cards and their buttons pass under a stationary pointer. */
:global([data-seasonal-event] .vocabulary-page .vocabulary-scroll-card),
:global([data-seasonal-event] .vocabulary-page .vocabulary-scroll-card :is(button, a, img, svg, [class*='transition-all'], [class*='transition-colors'])) {
  transition-property: opacity, transform, translate, rotate, scale;
}

/* Keep word cards in sync across Grid, List and Tree. These aliases use the
   same semantic Christmas colors as the rest of the application. */
[data-seasonal-event='christmas'] .vocabulary-page {
  --vocab-category-ink: var(--seasonal-fir);
  --vocab-category-wash: color-mix(in srgb,var(--seasonal-fir) 12%,transparent);
}
[data-seasonal-event='christmas'] .vocabulary-page :deep([data-vocab-chip='category']) {
  --vocab-chip-ink: var(--vocab-category-ink);
}
[data-seasonal-event='christmas'] .vocabulary-page :deep([data-vocab-chip='tag']) {
  --vocab-chip-ink: var(--seasonal-teal);
}
[data-seasonal-event='christmas'] .vocabulary-page :deep([data-vocab-chip='easy']) {
  --vocab-chip-ink: var(--seasonal-fir);
}
[data-seasonal-event='christmas'] .vocabulary-page :deep([data-vocab-chip='medium']) {
  --vocab-chip-ink: var(--seasonal-gold);
}
[data-seasonal-event='christmas'] .vocabulary-page :deep([data-vocab-chip='hard']) {
  --vocab-chip-ink: var(--seasonal-ink);
}
[data-seasonal-event='christmas'] .vocabulary-page :deep([data-vocab-chip]) {
  color: var(--vocab-chip-ink, var(--seasonal-ink));
  background-color: color-mix(in srgb,var(--vocab-chip-ink,var(--seasonal-ink)) 12%,transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb,var(--vocab-chip-ink,var(--seasonal-ink)) 42%,transparent);
}
</style>
