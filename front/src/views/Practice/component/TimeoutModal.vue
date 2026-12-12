<template>
  <Transition name="app-modal" appear @after-leave="finishRestart">
    <div
      v-if="show && !restarting"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-2 sm:p-4"
    >
        <div
          data-app-modal-panel data-seasonal-dialog class="bg-white dark:bg-black/90 border border-black/10 dark:border-white/10 rounded-3xl p-5 sm:p-8 max-w-md w-full shadow-2xl"
        >
          <div class="text-center">
            <div class="text-5xl sm:text-6xl mb-4">⏰</div>
            <h3 class="text-3xl font-bold text-red-600 dark:text-red-400 mb-2">
              {{ t("practice.timeUp") || "Time's Up!" }}
            </h3>
            <p class="text-lg text-black/70 dark:text-white/70 mb-6">
              {{ t("practice.timeUpMessage") || "You ran out of time. Better luck next time!" }}
            </p>

            <div class="space-y-3 mb-6">
              <div class="p-4 bg-black/5 dark:bg-white/5 rounded-xl">
                <p class="text-sm text-black/60 dark:text-white/60 mb-1">
                  {{ t("practice.correctAnswer") || "Correct Answer" }}:
                </p>
                <p class="text-xl font-bold text-primary-500 dark:text-primary-400">
                  {{ correctAnswer }}
                </p>
              </div>
            </div>

            <button
              @click="restarting = true"
              class="w-full py-4 px-6 bg-gradient-to-r from-red-500 to-red-600 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-red-500/25 transition-all"
            >
              {{ t("practice.backToMenu") || "Back to Menu" }}
            </button>
          </div>
        </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { ref, watch } from "vue";

const { t } = useI18n();

const props = defineProps<{
  show: boolean;
  correctAnswer: string;
}>();

const emit = defineEmits<{
  (e: "close"): void;
  (e: "restart"): void;
}>();

const restarting = ref(false);
watch(() => props.show, (show) => { if (show) restarting.value = false; });
function finishRestart() {
  if (restarting.value) emit("restart");
}
</script>
