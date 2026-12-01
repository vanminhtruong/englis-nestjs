<template>
  <div class="min-h-screen bg-white dark:bg-black px-3 py-4 sm:p-4 md:p-8">
    <div class="max-w-7xl mx-auto">
      <!-- Header -->
      <div v-scroll-reveal class="mb-8">
        <h1
          class="text-2xl sm:text-4xl font-bold bg-gradient-to-r from-primary-500 to-secondary-500 bg-clip-text text-transparent mb-2"
        >
          {{ t("history.title") }}
        </h1>
        <p class="text-gray-600 dark:text-gray-400">
          {{ t("history.subtitle") }}
        </p>
      </div>

      <!-- Statistics Cards -->
      <StatisticsCards :statistics="statistics" />

      <!-- Bulk Actions -->
      <div v-scroll-reveal
        v-if="filteredHistories.length > 0"
        class="bg-gradient-to-br from-white to-gray-50 dark:from-white/5 dark:to-white/[0.02] border border-gray-200 dark:border-white/10 rounded-2xl p-4 mb-6"
      >
        <div class="flex flex-wrap items-center gap-3">
          <!-- Select All Checkbox -->
          <label class="flex items-center gap-2 cursor-pointer">
            <CustomCheckbox
              :checked="isAllSelected"
              :disabled="selectingAll || loading"
              @change="toggleSelectAll"
            />
            <span class="text-sm font-medium text-gray-700 dark:text-gray-300">
              {{ t("history.selectAll") }}
            </span>
          </label>

          <!-- Selected Count -->
          <span
            v-if="hasSelected"
            class="text-sm text-gray-600 dark:text-gray-400"
          >
            {{ t("history.selected", { count: selectedIds.size }) }}
          </span>

          <div class="flex-1"></div>

          <!-- Action Buttons -->
          <button
            v-if="hasSelected"
            :disabled="selectingAll || loading"
            @click="handleDeleteSelected"
            class="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl text-sm font-medium transition-all flex items-center gap-2"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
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
            {{ t("history.deleteSelected") }}
          </button>

          <button
            @click="handleDeleteAll"
            class="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium transition-all flex items-center gap-2"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <polyline points="3 6 5 6 21 6"></polyline>
              <path
                d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"
              ></path>
              <line x1="10" y1="11" x2="10" y2="17"></line>
              <line x1="14" y1="11" x2="14" y2="17"></line>
            </svg>
            {{ t("history.deleteAll") }}
          </button>
        </div>
      </div>

      <!-- Filters -->
      <HistoryFilters v-model="filter" />

      <Transition
        enter-active-class="transition duration-500 ease-out"
        enter-from-class="opacity-0 translate-y-4"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition duration-300 ease-in"
        leave-from-class="opacity-100 translate-y-0"
        leave-to-class="opacity-0 translate-y-4"
        mode="out-in"
      >
        <!-- Loading -->
        <AppLoading v-if="loading" />

        <!-- Empty State -->
        <EmptyState v-else-if="filteredHistories.length === 0" />

        <!-- History List -->
        <HistoryList
          v-else
          :histories="filteredHistories"
          :format-time="formatTime"
          :format-date="formatDate"
          :selected-ids="selectedIds"
          @delete-history="deleteHistory"
          @toggle-selection="toggleSelection"
        />
      </Transition>
      <Pagination
        v-if="filteredHistories.length > 0 && pageCount > 1"
        :page="page"
        :page-count="pageCount"
        @update:page="handlePageChange"
        @page-change="handlePageChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, ref, watch } from "vue";
import { historyService } from "./service/history.service";
import { useToast } from "../../composables/useToast";
import CustomCheckbox from "../../components/CustomCheckbox.vue";
import { useI18n } from "vue-i18n";
import { useHistoryState } from "./composable/manager-state/useHistoryState";
import { useHistoryHandle } from "./composable/manager-handle/useHistoryHandle";
import { useHistoryMount } from "./composable/manager-mount/useHistoryMount";

// Components
const StatisticsCards = defineAsyncComponent(
  () => import("./component/StatisticsCards.vue") as any
);
const HistoryFilters = defineAsyncComponent(
  () => import("./component/HistoryFilters.vue") as any
);
const EmptyState = defineAsyncComponent(
  () => import("./component/EmptyState.vue") as any
);
const HistoryList = defineAsyncComponent(
  () => import("./component/HistoryList.vue") as any
);
const Pagination = defineAsyncComponent(
  () => import("../../components/Pagination.vue") as any
);
const AppLoading = defineAsyncComponent(
  () => import("../../components/common/AppLoading.vue") as any
);

const { t } = useI18n();

// State
const {
  histories,
  statistics,
  loading,
  filter,
  filteredHistories,
  page,
  limit,
  pageCount,
  setMeta,
  setPage,
  selectedIds,
  isAllSelected,
  hasSelected,
  selectAll,
  toggleSelection,
  clearSelection,
} = useHistoryState();

// Handles
const {
  loadHistory,
  loadStatistics,
  handleNewHistory,
  handleHistoryDeleted,
  formatTime,
  formatDate,
  handleDeleteVocabulary,
  deleteHistory,
  deleteManyHistories,
  deleteAllHistories,
} = useHistoryHandle(
  histories,
  statistics,
  loading,
  filter,
  t,
  setMeta,
  page,
  limit
);

// Mount
useHistoryMount(
  loadHistory,
  loadStatistics,
  handleNewHistory,
  handleHistoryDeleted
);

const selectingAll = ref(false);
let selectionRequest = 0;
const toast = useToast();
async function toggleSelectAll() {
  if (selectingAll.value || loading.value) return;
  if (isAllSelected.value) { clearSelection(); return; }
  const request = ++selectionRequest;
  selectingAll.value = true;
  const range = filter.value.dateRange;
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  if (range === 'week') from.setDate(from.getDate() - 7);
  if (range === 'month') from.setMonth(from.getMonth() - 1);
  try {
    const ids = await historyService.loadSelectionIds({ action: filter.value.action === 'all' ? undefined : filter.value.action, from: range && range !== 'all' ? from.toISOString() : undefined });
    if (request === selectionRequest) selectAll(ids);
  } catch {
    if (request === selectionRequest) toast.showError(t('history.selectionError'));
  } finally {
    if (request === selectionRequest) selectingAll.value = false;
  }
}

watch(filter, () => {
  selectionRequest++;
  selectingAll.value = false;
  clearSelection();
  setPage(1);
  void loadHistory(1);
}, { deep: true });

function handlePageChange(p: number) {
  if (p === page.value) return;
  setPage(p);
  loadHistory(p);
}

async function handleDeleteSelected() {
  deleteManyHistories(Array.from(selectedIds.value), () => {
    clearSelection();
  });
}

async function handleDeleteAll() {
  deleteAllHistories(() => {
    clearSelection();
  });
}
</script>

<script lang="ts">
export default {
  name: "HistoryView",
};
</script>
