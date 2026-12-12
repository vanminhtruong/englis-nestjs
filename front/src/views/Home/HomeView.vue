<template>
  <div data-seasonal-home class="min-h-screen bg-white dark:bg-black">
    <!-- Hero Section -->
    <section
      class="relative min-h-[90dvh] flex items-center justify-center overflow-hidden"
    >
      <!-- Background Gradient -->
      <div
        class="absolute inset-0 bg-gradient-to-br from-primary-50 via-white to-secondary-50 dark:from-black dark:via-black dark:to-black z-0"
      ></div>

      <!-- Animated Background Elements -->
      <div data-seasonal-ambient class="absolute inset-0 overflow-hidden">
        <div
          class="absolute top-10 left-0 sm:top-20 sm:left-20 w-48 h-48 sm:w-72 sm:h-72 bg-primary-200/20 rounded-full blur-3xl animate-pulse"
        ></div>
        <div
          class="absolute bottom-10 right-4 sm:bottom-20 sm:right-20 w-56 h-56 sm:w-96 sm:h-96 bg-secondary-200/20 rounded-full blur-3xl animate-pulse delay-1000"
        ></div>
        <div
          class="absolute top-1/2 left-1/3 w-40 h-40 sm:w-64 sm:h-64 bg-primary-300/10 rounded-full blur-2xl animate-pulse delay-500"
        ></div>
      </div>

      <!-- Content -->
      <div class="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-8 py-10 sm:py-16">
        <div class="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <!-- Text Content -->
          <div v-scroll-reveal data-home-hero-copy class="text-center lg:text-left">
            <h1
              data-seasonal-heading-live-container
              class="text-3xl xs:text-4xl sm:text-5xl lg:text-7xl font-bold text-gray-900 dark:text-white mb-6 leading-tight"
            >
              <span
                class="block min-h-[1.2em]"
                :data-seasonal-heading-live="t('home.heroTitlePrefix')"
              >
                {{ displayedPrefix
                }}<span
                  v-if="typingPhase === 'prefix'"
                  data-seasonal-typing-caret
                  aria-hidden="true"
                  class="animate-pulse inline-block align-middle h-[0.8em] w-[2px] bg-current ml-1"
                ></span>
              </span>
              <span
                class="block min-h-[1.2em]"
                :data-seasonal-heading-live="t('home.heroTitleBrand')"
              >
                <span
                  data-home-hero-brand class="bg-gradient-to-r from-primary-500 to-secondary-500 bg-clip-text text-transparent"
                  >{{ displayedBrand }}</span
                ><span
                  v-if="typingPhase !== 'prefix'"
                  data-seasonal-typing-caret
                  aria-hidden="true"
                  class="animate-pulse inline-block align-middle h-[0.8em] w-[2px] bg-primary-500 ml-1"
                ></span>
              </span>
            </h1>
            <p
              data-home-hero-subtitle class="text-base sm:text-xl text-gray-600 dark:text-gray-400 mb-6 sm:mb-8 leading-relaxed max-w-lg mx-auto lg:mx-0"
            >
              {{ t("home.heroSubtitle") }}
            </p>
            <div
              class="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start"
            >
              <RouterLink
                to="/practice"
                class="px-4 sm:px-8 py-4 bg-gradient-to-r from-primary-500 to-secondary-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary-500/25 transition-all flex items-center justify-center gap-2"
              >
                <span>{{ t("home.heroPrimaryCta") }}</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <polygon points="5 3 19 12 5 21 5 3"></polygon>
                </svg>
              </RouterLink>
              <RouterLink
                to="/about"
                class="px-4 sm:px-8 py-4 bg-gray-100 dark:bg-white/10 text-gray-900 dark:text-white font-semibold rounded-xl hover:bg-gray-200 dark:hover:bg-white/20 transition-all flex items-center justify-center gap-2"
              >
                <span>{{ t("home.heroSecondaryCta") }}</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="M12 16v-4"></path>
                  <path d="M12 8h.01"></path>
                </svg>
              </RouterLink>
            </div>
          </div>

          <!-- Hero Image -->
          <div class="relative">
            <div
              v-scroll-reveal="activeSeasonalEvent?.id === 'halloween' ? 'immediate-if-visible' : undefined"
              class="relative w-full max-w-md mx-auto lg:max-w-none"
            >
              <!-- Main Game Card -->
              <div
                class="relative bg-gradient-to-br from-primary-500 to-secondary-500 rounded-3xl p-1 shadow-2xl transform hover:scale-105 transition-transform duration-300"
              >
                <div class="bg-white dark:bg-black rounded-3xl p-5 sm:p-8">
                  <div
                    class="relative aspect-square bg-gradient-to-br from-primary-100 to-secondary-100 dark:from-primary-900/20 dark:to-secondary-900/20 rounded-2xl flex items-center justify-center"
                  >
                    <dialog
                      id="home-model-preview"
                      data-app-modal-panel
                      ref="modelDialog"
                      open
                      :data-seasonal-dialog="modelExpanded ? '' : undefined"
                      :role="modelExpanded ? 'dialog' : 'group'"
                      :aria-label="t('home.modelPreviewTitle')"
                      class="home-model-preview bg-white dark:bg-black text-gray-900 dark:text-white border-gray-200 dark:border-white/10"
                      @cancel.prevent
                    >
                      <header v-show="modelExpanded" class="flex items-center justify-between gap-3 px-3 sm:px-4 py-2 border-b border-gray-200 dark:border-white/10">
                        <h2 class="text-sm sm:text-base font-semibold text-gray-900 dark:text-white">
                          {{ activeSeasonalEvent ? t(`seasonalThemes.events.${activeSeasonalEvent.id}.title`) : t('home.modelPreviewTitle') }}
                        </h2>
                        <button
                          ref="modelCloseButton"
                          type="button"
                          data-home-model-close
                          class="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center bg-gray-100 dark:bg-white/10 text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-white/20 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-500"
                          :aria-label="t('home.modelPreviewClose')"
                          :title="t('home.modelPreviewClose')"
                          @click="closeModelPreview"
                        >
                          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
                        </button>
                      </header>
                      <div class="home-model-preview-body">
                        <div
                          id="home-model-preview-stage"
                          class="home-model-preview-stage flex items-center justify-center"
                          :class="modelExpanded ? 'bg-gradient-to-br from-primary-100 to-secondary-100 dark:from-primary-900/20 dark:to-secondary-900/20 rounded-2xl overflow-hidden' : ''"
                        >
                          <SeasonalHeroModel
                            v-if="activeSeasonalEvent"
                            :key="activeSeasonalEvent.id === 'halloween' ? 'halloween' : 'seasonal'"
                            :event-id="activeSeasonalEvent.id"
                            :label="t(`seasonalThemes.events.${activeSeasonalEvent.id}.title`)"
                          />
                          <Rotating3DCube v-else :size="120" />
                        </div>
                      </div>
                    </dialog>
                    <button
                      ref="modelExpandButton"
                      data-home-model-expand
                      type="button"
                      aria-haspopup="dialog"
                      aria-controls="home-model-preview"
                      :aria-expanded="modelExpanded"
                      :aria-label="t('home.modelPreviewOpen')"
                      :title="t('home.modelPreviewOpen')"
                      class="absolute z-10 bottom-2.5 right-2.5 sm:bottom-3 sm:right-3 w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-primary-200 dark:border-primary-700/60 bg-white/90 dark:bg-black/80 text-primary-700 dark:text-primary-300 shadow-sm flex items-center justify-center hover:bg-primary-50 dark:hover:bg-primary-900/40 hover:text-primary-600 dark:hover:text-primary-200 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-500"
                      @click.stop="openModelPreview"
                    >
                      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3"/>
                        <path d="m12 7 4.5 2.5v5L12 17l-4.5-2.5v-5L12 7Zm0 5 4.5-2.5M12 12 7.5 9.5M12 12v5"/>
                      </svg>
                    </button>
                  </div>
                  <h3
                    class="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-4 sm:mt-6 mb-2"
                  >
                    {{ t("home.featureRichCollectionsTitle") }}
                  </h3>
                  <p class="text-gray-600 dark:text-gray-400">
                    {{ t("home.featureRichCollectionsText") }}
                  </p>
                </div>
              </div>

              <!-- Floating Cards -->
              <div
                data-normal-role="decoration" class="absolute -top-4 -right-2 sm:-top-8 sm:-right-8 w-14 h-14 sm:w-24 sm:h-24 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl shadow-xl transform rotate-12 hover:rotate-6 transition-transform duration-300"
              ></div>
              <div
                data-normal-role="decoration" class="absolute -bottom-3 -left-2 sm:-bottom-6 sm:-left-6 w-12 h-12 sm:w-20 sm:h-20 bg-gradient-to-br from-green-400 to-blue-500 rounded-xl shadow-xl transform -rotate-12 hover:-rotate-6 transition-transform duration-300"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Features Section -->
    <section class="py-12 sm:py-24 bg-white dark:bg-black">
      <div class="max-w-[1400px] mx-auto px-4 sm:px-8">
        <div v-scroll-reveal class="text-center mb-16">
          <h2
            class="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 dark:text-white mb-4"
          >
            {{ t("home.featuresTitle") }}
          </h2>
          <p class="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            {{ t("home.featuresSubtitle") }}
          </p>
        </div>

        <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8">
          <!-- Feature 1 -->
          <div v-scroll-reveal.paint.rise
            class="group p-5 sm:p-8 bg-gray-50 dark:bg-white/5 rounded-2xl hover:bg-primary-50 dark:hover:bg-white/10 transition-all duration-300 hover:shadow-xl hover:shadow-primary-500/10"
          >
            <div
              data-normal-role="icon" class="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"
                ></path>
              </svg>
            </div>
            <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-3">
              {{ t("home.featureRichCollectionsTitle") }}
            </h3>
            <p class="text-gray-600 dark:text-gray-400 leading-relaxed">
              {{ t("home.featureRichCollectionsText") }}
            </p>
          </div>

          <!-- Feature 2 -->
          <div v-scroll-reveal.paint.rise
            class="group p-5 sm:p-8 bg-gray-50 dark:bg-white/5 rounded-2xl hover:bg-primary-50 dark:hover:bg-white/10 transition-all duration-300 hover:shadow-xl hover:shadow-primary-500/10"
          >
            <div
              data-normal-role="icon" class="w-16 h-16 bg-gradient-to-br from-secondary-500 to-secondary-600 rounded-xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
            </div>
            <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-3">
              {{ t("home.featurePersonalizedTitle") }}
            </h3>
            <p class="text-gray-600 dark:text-gray-400 leading-relaxed">
              {{ t("home.featurePersonalizedText") }}
            </p>
          </div>

          <!-- Feature 3 -->
          <div v-scroll-reveal.paint.rise
            class="group p-5 sm:p-8 bg-gray-50 dark:bg-white/5 rounded-2xl hover:bg-primary-50 dark:hover:bg-white/10 transition-all duration-300 hover:shadow-xl hover:shadow-primary-500/10"
          >
            <div
              data-normal-role="icon" class="w-16 h-16 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                <path d="M2 17l10 5 10-5"></path>
                <path d="M2 12l10 5 10-5"></path>
              </svg>
            </div>
            <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-3">
              {{ t("home.featureLearnAnywhereTitle") }}
            </h3>
            <p class="text-gray-600 dark:text-gray-400 leading-relaxed">
              {{ t("home.featureLearnAnywhereText") }}
            </p>
          </div>

          <!-- Feature 4 -->
          <div v-scroll-reveal.paint.rise
            class="group p-5 sm:p-8 bg-gray-50 dark:bg-white/5 rounded-2xl hover:bg-primary-50 dark:hover:bg-white/10 transition-all duration-300 hover:shadow-xl hover:shadow-primary-500/10"
          >
            <div
              data-normal-role="icon" class="w-16 h-16 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M12 20V10"></path>
                <path d="M18 20V4"></path>
                <path d="M6 20v-4"></path>
              </svg>
            </div>
            <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-3">
              {{ t("home.featureProgressTitle") }}
            </h3>
            <p class="text-gray-600 dark:text-gray-400 leading-relaxed">
              {{ t("home.featureProgressText") }}
            </p>
          </div>

          <!-- Feature 5 -->
          <div v-scroll-reveal.paint.rise
            class="group p-5 sm:p-8 bg-gray-50 dark:bg-white/5 rounded-2xl hover:bg-primary-50 dark:hover:bg-white/10 transition-all duration-300 hover:shadow-xl hover:shadow-primary-500/10"
          >
            <div
              data-normal-role="icon" class="w-16 h-16 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <circle cx="12" cy="12" r="10"></circle>
                <path d="M12 6v6l4 2"></path>
              </svg>
            </div>
            <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-3">
              {{ t("home.featureUpToDateTitle") }}
            </h3>
            <p class="text-gray-600 dark:text-gray-400 leading-relaxed">
              {{ t("home.featureUpToDateText") }}
            </p>
          </div>

          <!-- Feature 6 -->
          <div v-scroll-reveal.paint.rise
            class="group p-5 sm:p-8 bg-gray-50 dark:bg-white/5 rounded-2xl hover:bg-primary-50 dark:hover:bg-white/10 transition-all duration-300 hover:shadow-xl hover:shadow-primary-500/10"
          >
            <div
              data-normal-role="icon" class="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M9 11l3 3L22 4"></path>
                <path
                  d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"
                ></path>
              </svg>
            </div>
            <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-3">
              {{ t("home.featureSafePrivateTitle") }}
            </h3>
            <p class="text-gray-600 dark:text-gray-400 leading-relaxed">
              {{ t("home.featureSafePrivateText") }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Stats Section -->
    <ScrollReveal as="section" data-seasonal-home-stats
      class="py-12 sm:py-20 bg-gradient-to-br from-gray-900 to-black dark:from-black dark:to-black text-white"
    >
      <div class="max-w-[1400px] mx-auto px-4 sm:px-8">
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-8 text-center">
          <div class="group">
            <div
              data-normal-role="title" class="text-3xl sm:text-5xl font-bold bg-gradient-to-r from-primary-400 to-primary-300 bg-clip-text text-transparent mb-2 group-hover:scale-110 transition-transform"
            >
              10k+
            </div>
            <p class="text-gray-400 dark:text-gray-500 text-lg">
              {{ t("home.statsWordsLearned") }}
            </p>
          </div>
          <div class="group">
            <div
              data-normal-role="title" class="text-3xl sm:text-5xl font-bold bg-gradient-to-r from-secondary-400 to-secondary-300 bg-clip-text text-transparent mb-2 group-hover:scale-110 transition-transform"
            >
              500+
            </div>
            <p class="text-gray-400 dark:text-gray-500 text-lg">
              {{ t("home.statsVocabularySets") }}
            </p>
          </div>
          <div class="group">
            <div
              data-normal-role="title" class="text-3xl sm:text-5xl font-bold bg-gradient-to-r from-green-400 to-green-300 bg-clip-text text-transparent mb-2 group-hover:scale-110 transition-transform"
            >
              3+
            </div>
            <p class="text-gray-400 dark:text-gray-500 text-lg">
              {{ t("home.statsLanguagesSupported") }}
            </p>
          </div>
          <div class="group">
            <div
              data-normal-role="title" class="text-3xl sm:text-5xl font-bold bg-gradient-to-r from-purple-400 to-purple-300 bg-clip-text text-transparent mb-2 group-hover:scale-110 transition-transform"
            >
              30 min
            </div>
            <p class="text-gray-400 dark:text-gray-500 text-lg">
              {{ t("home.statsAverageDailyPractice") }}
            </p>
          </div>
        </div>
      </div>
    </ScrollReveal>
  </div>
</template>

<script setup lang="ts">
import { RouterLink } from "vue-router";
import ScrollReveal from "../../components/common/ScrollReveal.vue";
import { useI18n } from "vue-i18n";
import { seasonalActiveEventKey } from "../../composables/useSeasonalCalendar";
import { loadSeasonalScene } from "./component/seasonal-model/loadSeasonalScene";
import { useModalScrollLock } from "../../composables/useModalScrollLock";
import { animateNativeModalExit } from "../../utils/nativeModalMotion";
import {
  inject,
  ref,
  nextTick,
  onMounted,
  onBeforeUnmount,
  watch,
  defineAsyncComponent,
} from "vue";

// Lazy load 3D Cube for better performance
const Rotating3DCube = defineAsyncComponent(
  () => import("./component/Rotating3DCube.vue")
);

const SeasonalHeroModel = defineAsyncComponent(
  () => import("./component/SeasonalHeroModel.vue")
);

const activeSeasonalEvent = inject(seasonalActiveEventKey, undefined);
watch(() => activeSeasonalEvent?.value?.id, (id) => {
  // Fetch the mesh while the separate Vue renderer chunk is loading.
  if (id === 'christmas' || id === 'halloween') void loadSeasonalScene(id).catch(() => {});
}, { immediate: true });
const { t, locale } = useI18n();

const modelDialog = ref<HTMLDialogElement | null>(null);
const modelExpandButton = ref<HTMLButtonElement | null>(null);
const modelCloseButton = ref<HTMLButtonElement | null>(null);
const modelExpanded = ref(false);
const { lockScroll: lockModelScroll, unlockScroll: unlockModelScroll } = useModalScrollLock();
const backgroundAnimations = new Set<Animation>();

function pauseBackgroundAnimations(dialog: HTMLDialogElement) {
  for (const animation of document.getAnimations()) {
    const target = (animation.effect as KeyframeEffect | null)?.target;
    if (animation instanceof CSSAnimation && animation.playState === 'running' &&
      target instanceof Element && !dialog.contains(target) && !target.contains(dialog)) {
      animation.pause();
      backgroundAnimations.add(animation);
    }
  }
}

async function openModelPreview() {
  const dialog = modelDialog.value;
  if (!dialog || modelExpanded.value) return;
  modelExpanded.value = true;
  await nextTick();
  if (!dialog.isConnected || !modelExpanded.value) return;
  // Promote the same canvas to the native top layer. No remount, second scene,
  // GPU upload or full-screen backdrop blur.
  dialog.close();
  dialog.showModal();
  lockModelScroll();
  pauseBackgroundAnimations(dialog);
  modelCloseButton.value?.focus({ preventScroll: true });
}

function restoreModelPreview() {
  modelExpanded.value = false;
  unlockModelScroll();
  for (const animation of backgroundAnimations) {
    if (animation.playState === 'paused') animation.play();
  }
  backgroundAnimations.clear();
}

async function closeModelPreview() {
  const dialog = modelDialog.value;
  if (!dialog || !modelExpanded.value || dialog.hasAttribute('data-app-modal-closing')) return;
  await animateNativeModalExit(dialog);
  if (!dialog.isConnected || !modelExpanded.value) return;
  dialog.close();
  dialog.show();
  restoreModelPreview();
  modelExpandButton.value?.focus({ preventScroll: true });
}

const displayedPrefix = ref("");
const displayedBrand = ref("");
const typingPhase = ref<"prefix" | "brand" | "done">("prefix");
let isComponentMounted = false;
let currentLoopId = 0;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const typeText = async () => {
  const myLoopId = ++currentLoopId;

  while (isComponentMounted && myLoopId === currentLoopId) {
    const prefix = t("home.heroTitlePrefix");
    const brand = t("home.heroTitleBrand");

    // Reset
    displayedPrefix.value = "";
    displayedBrand.value = "";
    typingPhase.value = "prefix";

    // Type prefix
    for (const char of prefix) {
      if (!isComponentMounted || myLoopId !== currentLoopId) return;
      displayedPrefix.value += char;
      await sleep(50 + Math.random() * 30);
    }

    typingPhase.value = "brand";

    // Type brand
    for (const char of brand) {
      if (!isComponentMounted || myLoopId !== currentLoopId) return;
      displayedBrand.value += char;
      await sleep(50 + Math.random() * 30);
    }

    typingPhase.value = "done";

    // Wait 1.2s before deleting
    await sleep(1200);

    if (!isComponentMounted || myLoopId !== currentLoopId) return;

    // Delete Brand
    typingPhase.value = "brand";
    while (displayedBrand.value.length > 0) {
      if (!isComponentMounted || myLoopId !== currentLoopId) return;
      displayedBrand.value = displayedBrand.value.slice(0, -1);
      await sleep(30);
    }

    // Delete Prefix
    typingPhase.value = "prefix";
    while (displayedPrefix.value.length > 0) {
      if (!isComponentMounted || myLoopId !== currentLoopId) return;
      displayedPrefix.value = displayedPrefix.value.slice(0, -1);
      await sleep(30);
    }

    await sleep(500);
  }
};

watch(locale, () => {
  typeText();
});

onMounted(() => {
  isComponentMounted = true;
  typeText();
});

onBeforeUnmount(() => {
  isComponentMounted = false;
  if (modelExpanded.value) modelDialog.value?.close();
  restoreModelPreview();
});
</script>

<script lang="ts">
export default {
  name: "HomeView",
};
</script>

<style scoped>
/* The inline scene retains the original hero's single flex layout. */
.home-model-preview:not(:modal),
.home-model-preview:not(:modal) .home-model-preview-body,
.home-model-preview:not(:modal) .home-model-preview-stage {
  display: contents;
}

.home-model-preview:modal {
  position: fixed;
  inset: 0;
  margin: auto;
  padding: 0;
  width: min(54rem, calc(100% - 12px));
  max-width: none;
  max-height: calc(100svh - 12px);
  border-width: 1px;
  border-radius: 1rem;
  overflow: hidden;
  overscroll-behavior: contain;
  box-shadow: 0 24px 80px rgb(0 0 0 / .30);
}


.home-model-preview::backdrop {
  background: rgb(0 0 0 / .72);
}

.home-model-preview:modal .home-model-preview-body {
  display: flex;
  justify-content: center;
  padding: 6px;
}

.home-model-preview:modal .home-model-preview-stage {
  width: min(100%, 52rem, calc(100svh - 5.5rem));
  aspect-ratio: 1;
  container-type: inline-size;
}

.home-model-preview:modal .home-model-preview-stage :deep(.seasonal-model) {
  max-width: none;
  touch-action: none;
}

.home-model-preview:modal .home-model-preview-stage :deep(.cube-container) {
  --cube-size: clamp(48px, 36cqw, 270px) !important;
  perspective: calc(var(--cube-size) * 5);
  touch-action: none;
}

@media (min-width: 640px) {
  .home-model-preview:modal .home-model-preview-body { padding: 12px; }
}

</style>
