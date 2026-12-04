<template>
  <div class="relative">
    <!-- Toggle Button -->
    <button
      @click="togglePicker"
      class="group relative p-2.5 rounded-xl bg-white/10 dark:bg-white/5 hover:bg-gradient-to-r hover:from-primary-500/20 hover:to-secondary-500/20 border border-white/10 dark:border-white/10 hover:border-primary-500/40 transition-all duration-300 backdrop-blur-sm"
      :title="hasBackground ? 'Đổi nền' : 'Chọn nền'"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-5 h-5 text-black/70 dark:text-white/70 group-hover:text-primary-500 transition-colors"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
      <span
        v-if="hasBackground"
        class="absolute -top-1 -right-1 w-3 h-3 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full border-2 border-white dark:border-gray-900"
      ></span>
    </button>

    <!-- Picker Popup -->
    <Transition
      enter-active-class="transition-all duration-300 ease-out"
      enter-from-class="opacity-0 scale-95 translate-y-2"
      enter-to-class="opacity-100 scale-100 translate-y-0"
      leave-active-class="transition-all duration-200 ease-in"
      leave-from-class="opacity-100 scale-100 translate-y-0"
      leave-to-class="opacity-0 scale-95 translate-y-2"
    >
      <div
        v-if="isOpen"
        v-click-outside="closePicker"
        class="absolute top-full right-0 z-50 mt-2 flex w-80 max-w-[calc(100vw-2rem)] max-h-[min(78dvh,560px)] flex-col overflow-hidden rounded-2xl border border-black/10 bg-white shadow-2xl dark:border-white/10 dark:bg-black"
      >
        <!-- Header -->
        <div
          class="p-4 border-b border-black/10 dark:border-white/10 bg-gradient-to-r from-primary-500/10 to-secondary-500/10"
        >
          <div class="flex items-center justify-between">
            <h3
              class="text-lg font-bold bg-gradient-to-r from-primary-500 to-secondary-500 bg-clip-text text-transparent"
            >
              ✨ Chọn Hình Nền
            </h3>
            <button
              v-if="hasBackground"
              @click="clearBackground"
              class="text-xs px-3 py-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors font-medium"
            >
              Xóa nền
            </button>
          </div>
        </div>

        <!-- Presets and personal uploads are separated, not mixed into public categories. -->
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

        <PresetBackgroundCatalog v-if="pickerMode === 'preset'" :selected-url="modelValue" @select="applyPersonalBackground" />

        <CustomBackgroundsTab v-else :selected-url="modelValue" @select="applyPersonalBackground" />
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { useDesktopModalScrollLock } from "@/composables/useDesktopModalScrollLock";
import { ref, computed } from "vue";
import CustomBackgroundsTab from "./CustomBackgroundsTab.vue";

import PresetBackgroundCatalog from "./PresetBackgroundCatalog.vue";

const props = defineProps<{
  modelValue: string | null;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: string | null): void;
}>();

const isOpen = ref(false);
useDesktopModalScrollLock(isOpen);
const pickerMode = ref<"preset" | "custom">("preset");
const hasBackground = computed(() => !!props.modelValue);

const togglePicker = () => { isOpen.value = !isOpen.value; };
const closePicker = () => { isOpen.value = false; };

const applyPersonalBackground = (url: string) => {
  emit("update:modelValue", url);
  closePicker();
};

const clearBackground = () => {
  emit("update:modelValue", null);
  closePicker();
};

// Custom directive for click outside
type OutsideElement = HTMLElement & {
  mouseDownEvent?: (event: MouseEvent) => void;
  clickOutsideEvent?: (event: MouseEvent) => void;
};
const vClickOutside = {
  mounted(el: OutsideElement, binding: { value: () => void }) {
    let isMouseDownInside = false;
    let startX = 0;
    let startY = 0;

    el.mouseDownEvent = (event: MouseEvent) => {
      isMouseDownInside = el.contains(event.target as Node);
      startX = event.clientX;
      startY = event.clientY;
    };

    el.clickOutsideEvent = (event: MouseEvent) => {
      // Check if click is on the window scrollbar
      const isScrollbar =
        event.clientX >= document.documentElement.clientWidth ||
        event.clientY >= document.documentElement.clientHeight;

      // Check if mouse moved significantly (drag)
      const moved = Math.abs(event.clientX - startX) > 5 || Math.abs(event.clientY - startY) > 5;

      if (!isScrollbar && !moved && !isMouseDownInside && !el.contains(event.target as Node)) {
        binding.value();
      }
      isMouseDownInside = false;
    };

    setTimeout(() => {
      if (el.mouseDownEvent) document.addEventListener("mousedown", el.mouseDownEvent);
      if (el.clickOutsideEvent) document.addEventListener("click", el.clickOutsideEvent);
    }, 0);
  },
  unmounted(el: OutsideElement) {
    if (el.mouseDownEvent) document.removeEventListener("mousedown", el.mouseDownEvent);
    if (el.clickOutsideEvent) document.removeEventListener("click", el.clickOutsideEvent);
  },
};

</script>
