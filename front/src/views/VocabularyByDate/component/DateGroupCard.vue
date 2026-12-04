<template>
  <div
    v-scroll-reveal.list
    ref="cardRef"
    data-seasonal-card
    class="date-group-scroll-surface rounded-2xl border shadow-lg transition-all duration-500 overflow-hidden relative"
    :class="[
      hasBackground
        ? 'border-white/20 dark:border-white/10'
        : 'bg-white dark:bg-white/5 border-black/10 dark:border-white/10',
    ]"
    :style="hasBackground ? backgroundStyle : {}"
  >
    <!-- Background Overlay -->
    <div
      v-if="hasBackground"
      class="absolute inset-0 rounded-[inherit] bg-gradient-to-br from-black/40 via-black/20 to-black/50 pointer-events-none z-0"
    ></div>

    <!-- Content Container -->
    <div class="relative z-10">
      <!-- One full-width surface for the date header and all its controls. -->
      <div v-scroll-reveal.list data-date-header class="relative w-full">
        <slot
          name="header"
          :has-background="hasBackground"
          :toggle-background="togglePicker"
          :background-picker-open="showPicker"
        />
      </div>

      <!-- Main Content -->
      <slot></slot>
    </div>

    <!-- Background Picker Popup - Teleported to body -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        enter-from-class="opacity-0 scale-95 translate-y-2"
        enter-to-class="opacity-100 scale-100 translate-y-0"
        leave-active-class="transition-all duration-200 ease-in"
        leave-from-class="opacity-100 scale-100 translate-y-0"
        leave-to-class="opacity-0 scale-95 translate-y-2"
      >
        <div
          v-if="showPicker"
          ref="pickerRef"
          class="fixed z-[9999] flex w-80 max-w-[calc(100vw-2rem)] max-h-[min(78dvh,560px)] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-black"
          :style="pickerPosition"
        >
          <p v-if="saveFailed" role="alert" class="px-4 pt-3 text-sm text-red-700 dark:text-red-300">
            {{ $t("background.dateGroupSaveFailed") }}
          </p>
          <!-- Header -->
          <div class="p-4 border-b border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5">
            <div class="flex items-center justify-between">
              <h3
                class="text-lg font-bold bg-gradient-to-r from-primary-500 to-secondary-500 bg-clip-text text-transparent"
              >
                ✨ {{ $t("background.selectBackground") }}
              </h3>
              <div class="flex gap-2">
                <button
                  v-if="hasBackground"
                  @click="clearBackground"
                  :disabled="savingBackground"
                  class="text-xs px-3 py-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors font-medium"
                >
                  {{ $t("background.clear") }}
                </button>
                <button
                  @click="closePicker"
                  class="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-white/10 transition-colors text-gray-500 dark:text-white/60"
                >
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <!-- Library / custom upload switch -->
          <div class="flex border-b border-black/10 dark:border-white/10">
            <button
              type="button"
              data-seasonal-tab :aria-pressed="pickerMode === 'preset'" @click="pickerMode = 'preset'"
              class="flex-1 py-2.5 text-xs font-semibold transition-colors"
              :class="
                pickerMode === 'preset'
                  ? 'border-b-2 border-black/70 bg-black/5 text-black dark:border-white/50 dark:bg-white/10 dark:text-white'
                  : 'text-black/60 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/5'
              "
            >
              {{ $t("background.presetTab") }}
            </button>
            <button
              type="button"
              data-seasonal-tab :aria-pressed="pickerMode === 'custom'" @click="pickerMode = 'custom'"
              class="flex-1 py-2.5 text-xs font-semibold transition-colors"
              :class="
                pickerMode === 'custom'
                  ? 'border-b-2 border-black/70 bg-black/5 text-black dark:border-white/50 dark:bg-white/10 dark:text-white'
                  : 'text-black/60 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/5'
              "
            >
              ↑ {{ $t("background.personalTab") }}
            </button>
          </div>

          <PresetBackgroundCatalog
            v-if="pickerMode === 'preset'"
            :selected-url="backgroundUrl"
            :disabled="savingBackground"
            @select="selectPersonalBackground"
          />

          <CustomBackgroundsTab
            v-else
            :selected-url="backgroundUrl"
            @select="selectPersonalBackground"
          />
          <div v-if="canSaveLegacy" class="border-t border-black/10 p-3 dark:border-white/10">
            <button type="button" :disabled="savingBackground" @click="saveBackground(legacyBackground, true)"
              class="w-full rounded-lg bg-primary-500/10 px-3 py-2 text-sm font-medium text-primary-700 dark:text-primary-200">
              {{ $t("background.saveLegacyDateGroup") }}
            </button>
          </div>
        </div>
      </Transition>

      <!-- Click outside overlay -->
      <div v-if="showPicker" class="fixed inset-0 z-[9998]" @click="closePicker"></div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { useDesktopModalScrollLock } from "@/composables/useDesktopModalScrollLock";
import { resolveAssetUrl } from "@/utils/assetUrl";
import { ref, computed, watch } from "vue";
import PresetBackgroundCatalog from "@/components/common/PresetBackgroundCatalog.vue";
import CustomBackgroundsTab from "../../../components/common/CustomBackgroundsTab.vue";
import { useAuthStore } from "../../../stores/auth.store";
import { vocabularyByDateService } from "../service/vocabulary-by-date.service";


const props = defineProps<{
  itemId: string;
  savedBackground?: string | null;
}>();
const emit = defineEmits<{ (event: "background-change", value: string | null): void }>();

// Card reference for position calculation
const cardRef = ref<HTMLElement | null>(null);

const auth = useAuthStore();
const legacyBackground = computed(() => {
  try {
    return window.localStorage.getItem("vocabulary_bg_" + props.itemId);
  } catch {
    return null;
  }
});
const canSaveLegacy = computed(() => props.savedBackground === undefined && !!legacyBackground.value);
const backgroundUrl = computed(() =>
  props.savedBackground === undefined ? legacyBackground.value : props.savedBackground,
);
const hasBackground = computed(() => !!backgroundUrl.value);
const backgroundStyle = computed(() => ({
  backgroundImage: hasBackground.value ? "url(" + JSON.stringify(resolveAssetUrl(backgroundUrl.value)) + ")" : "",
  backgroundSize: "cover",
  backgroundPosition: "center",
  backgroundRepeat: "no-repeat",
}));
const savingBackground = ref(false);
const saveFailed = ref(false);

const showPicker = ref(false);
useDesktopModalScrollLock(showPicker);
const pickerMode = ref<"preset" | "custom">("preset");
const pickerRef = ref<HTMLElement | null>(null);

// Reactive picker position
const pickerPosition = ref({ top: "100px", right: "20px" });

const updatePickerPosition = () => {
  if (!cardRef.value) return;
  const rect = cardRef.value.getBoundingClientRect();
  const maxHeight = Math.min(window.innerHeight * 0.78, 560);
  const width = Math.min(320, window.innerWidth - 32);
  const top = Math.max(12, Math.min(rect.top + 60, window.innerHeight - maxHeight - 12));
  const right = Math.max(
    12,
    Math.min(window.innerWidth - rect.right + 10, window.innerWidth - width - 12),
  );
  pickerPosition.value = {
    top: `${top}px`,
    right: `${right}px`,
  };
};

watch(showPicker, (isOpen, _wasOpen, onCleanup) => {
  if (!isOpen) return;
  let frame = 0;
  const queuePosition = (event: Event) => {
    if (event.target instanceof Node && pickerRef.value?.contains(event.target)) return;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      updatePickerPosition();
    });
  };
  window.addEventListener("scroll", queuePosition, { capture: true, passive: true });
  window.addEventListener("resize", closePicker, { passive: true });
  onCleanup(() => {
    window.removeEventListener("scroll", queuePosition, true);
    window.removeEventListener("resize", closePicker);
    if (frame) cancelAnimationFrame(frame);
  });
});

const togglePicker = () => {
  showPicker.value = !showPicker.value;
  if (showPicker.value) {
    updatePickerPosition();
  }
};

const closePicker = () => {
  showPicker.value = false;
};

async function saveBackground(url: string | null, onlyIfMissing = false) {
  if (savingBackground.value) return;
  const account = auth.user?.id;
  const date = props.itemId;
  savingBackground.value = true;
  saveFailed.value = false;
  try {
    const value = await vocabularyByDateService.saveGroupBackground(date, url, onlyIfMissing);
    if (auth.user?.id === account && props.itemId === date) {
      emit("background-change", value);
      closePicker();
    }
  } catch {
    if (auth.user?.id === account && props.itemId === date) saveFailed.value = true;
  } finally {
    savingBackground.value = false;
  }
}

const selectPersonalBackground = (url: string) => saveBackground(url);
const clearBackground = () => saveBackground(null);

</script>
