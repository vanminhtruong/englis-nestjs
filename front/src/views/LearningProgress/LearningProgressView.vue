<template>
  <div class="min-h-screen bg-white dark:bg-black px-3 py-4 sm:p-4 md:p-8">
    <div class="max-w-7xl mx-auto">
      <!-- Header -->
      <div v-scroll-reveal class="mb-8">
        <h1
          class="text-2xl sm:text-4xl font-bold bg-gradient-to-r from-primary-500 to-secondary-500 bg-clip-text text-transparent mb-2"
        >
          {{ t("learningProgress.title") }}
        </h1>
        <p class="text-gray-600 dark:text-gray-400">
          {{ t("learningProgress.subtitle") }}
        </p>
      </div>

      <Transition
        enter-active-class="transition duration-500 ease-out"
        enter-from-class="opacity-0 translate-y-4"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition duration-300 ease-in"
        leave-from-class="opacity-100 translate-y-0"
        leave-to-class="opacity-0 translate-y-4"
        mode="out-in"
      >
        <!-- Loading State -->
        <AppLoading v-if="loading" />

        <!-- Error State -->
        <div v-else-if="error" class="text-center py-12">
          <div class="text-red-500 mb-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              class="mx-auto"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>
          <p class="text-gray-600 dark:text-gray-400">{{ error }}</p>
          <button
            @click="loadProgress"
            class="mt-4 px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
          >
            {{ t("common.retry") || "Thử lại" }}
          </button>
        </div>

        <!-- Content -->
        <div v-else-if="progress">
          <!-- Overview Stats -->
          <OverviewStats
            :total-words="progress.totalWords"
            :mastered-words="progress.masteredWords"
            :learning-words="progress.learningWords"
            :new-words="progress.newWords"
            :mastery-percentage="progress.masteryPercentage"
          />

          <!-- Rank Display -->
          <RankDisplay
            :rank="progress.rank"
            :rank-progress="progress.rankProgress"
            :total-score="progress.totalScore"
            :average-score="progress.averageScore"
          />

          <!-- Two Column Layout -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8 mb-5 sm:mb-8">
            <!-- Streak Card -->
            <StreakCard :streak="progress.streak" />

            <!-- Weekly Progress -->
            <WeeklyProgressChart :weekly-progress="progress.weeklyProgress" />
          </div>

          <!-- Practice Stats -->
          <PracticeStatsCard :practice-stats="progress.practiceStats" />

          <!-- Achievements -->
          <AchievementsGrid :achievements="progress.achievements" />
        </div>

        <!-- Empty State -->
        <div v-else class="empty-state">
          <div class="empty-illustration">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="120"
              height="120"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1"
              class="text-gray-300 dark:text-gray-600"
            >
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path
                d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"
              />
              <path d="M12 6v6l4 2" />
            </svg>
          </div>
          <h3 class="empty-title">{{ t("learningProgress.empty.title") }}</h3>
          <p class="empty-description">
            {{ t("learningProgress.empty.description") }}
          </p>
          <RouterLink data-seasonal-primary to="/vocabulary" class="empty-cta">
            {{ t("learningProgress.empty.startLearning") }}
          </RouterLink>
        </div>
      </Transition>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, defineAsyncComponent } from "vue";
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";
import { useLearningProgressI18n } from "./composable/useLearningProgressI18n";
import { useReplicaRefresh } from "../../composables/useReplicaRefresh";
import { learningProgressService } from "./service/learningProgress.service";
import type { LearningProgressData } from "./interface/types";

// Initialize i18n
useLearningProgressI18n();
const { t } = useI18n();

// Components
const OverviewStats = defineAsyncComponent(
  () => import("./component/OverviewStats.vue") as any
);
const RankDisplay = defineAsyncComponent(
  () => import("./component/RankDisplay.vue") as any
);
const StreakCard = defineAsyncComponent(
  () => import("./component/StreakCard.vue") as any
);
const WeeklyProgressChart = defineAsyncComponent(
  () => import("./component/WeeklyProgressChart.vue") as any
);
const PracticeStatsCard = defineAsyncComponent(
  () => import("./component/PracticeStatsCard.vue") as any
);
const AchievementsGrid = defineAsyncComponent(
  () => import("./component/AchievementsGrid.vue") as any
);
const AppLoading = defineAsyncComponent(
  () => import("../../components/common/AppLoading.vue") as any
);

// State
const loading = ref(true);
const error = ref<string | null>(null);
const progress = ref<LearningProgressData | null>(null);

// Load progress data
const loadProgress = async () => {
  loading.value = true;
  error.value = null;

  try {
    progress.value = await learningProgressService.getProgress();
  } catch (err) {
    console.error("Failed to load learning progress:", err);
    error.value = "Không thể tải dữ liệu tiến độ học.";
  } finally {
    loading.value = false;
  }
};

useReplicaRefresh(async () => {
  const next = await learningProgressService.getProgress();
  progress.value = next;
  error.value = null;
});
onMounted(() => {
  loadProgress();
});
</script>

<script lang="ts">
export default {
  name: "LearningProgressView",
};
</script>

<style scoped>
.empty-state {
  @apply text-center py-16;
}

.empty-illustration {
  @apply mb-6;
}

.empty-title {
  @apply text-2xl font-bold text-gray-900 dark:text-white mb-2;
}

.empty-description {
  @apply text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto;
}

.empty-cta {
  @apply inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-500 to-secondary-500 text-white font-medium rounded-xl hover:shadow-lg hover:shadow-primary-500/30 transition-all duration-300;
}
</style>
