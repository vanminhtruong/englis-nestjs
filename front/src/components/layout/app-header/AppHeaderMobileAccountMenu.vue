<template>
  <Transition
    enter-active-class="transition-all duration-300 ease-out"
    enter-from-class="opacity-0 -translate-y-2"
    enter-to-class="opacity-100 translate-y-0"
    leave-active-class="transition-all duration-200 ease-in"
    leave-from-class="opacity-100 translate-y-0"
    leave-to-class="opacity-0 -translate-y-2"
  >
    <div
      v-if="isOpen"
      id="header-mobile-account"
      data-account-menu-panel
      class="xl:hidden max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain px-4 py-4 bg-white/95 dark:bg-black/95 backdrop-blur-xl border-t border-gray-200 dark:border-white/10"
    >
      <div class="mb-4 flex min-w-0 items-center gap-3 px-2">
        <img
          :src="userAvatarSrc"
          alt="Avatar"
          data-header-avatar
          class="w-12 h-12 rounded-full border-2 border-primary-500"
        />
        <div class="flex min-w-0 flex-1 flex-col">
          <span class="truncate font-semibold text-gray-900 dark:text-white text-sm">{{
            authStore.user?.fullName
          }}</span>
          <span class="truncate text-xs text-gray-500 dark:text-gray-400">{{
            authStore.user?.email
          }}</span>
        </div>
      </div>
      <div class="px-2 mb-4">
        <div
          class="px-4 py-3 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 flex items-center gap-3"
        >
          <div class="flex min-w-0 flex-1 items-center gap-3">
            <div
              class="w-10 h-10 rounded-lg bg-primary-500/10 dark:bg-primary-500/20 flex items-center justify-center text-primary-500 dark:text-primary-300"
            >
              <SeasonalHeaderIcon kind="language" compact>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M2 12h20" />
                  <path
                    d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"
                  />
                </svg>
              </SeasonalHeaderIcon>
            </div>
            <div class="flex min-w-0 flex-1 flex-col">
              <span
                class="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400"
                >{{ t("header.language") }}</span
              >
              <span
                class="text-sm font-semibold text-gray-900 dark:text-white"
                >{{ currentLanguageName }}</span
              >
            </div>
          </div>
          <LanguageSwitcher seasonal-header class="shrink-0" />
        </div>
      </div>
      <AccountMenuLinks @close="$emit('close-menu')">
        <template #logout>
          <button
            @click="$emit('logout')"
            class="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-red-500 hover:bg-red-600 text-white transition-all font-medium"
          >
            <SeasonalHeaderIcon kind="logout" compact>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </SeasonalHeaderIcon>
            <span>{{ t("header.logout") }}</span>
          </button>
        </template>
      </AccountMenuLinks>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { defineAsyncComponent } from "vue";
import { useI18n } from "vue-i18n";
import SeasonalHeaderIcon from "./SeasonalHeaderIcon.vue";
import AccountMenuLinks from "./AccountMenuLinks.vue";
import { useAuthStore } from "../../../stores/auth.store";
import { useLanguage } from "../../../composables/useLanguage";

const LanguageSwitcher = defineAsyncComponent(
  () => import("../../LanguageSwitcher.vue") as any
);

const props = defineProps<{
  isOpen: boolean;
  userAvatarSrc: string;
}>();

const emit = defineEmits<{
  (e: "close-menu"): void;
  (e: "logout"): void;
}>();

const authStore = useAuthStore();
const { t } = useI18n();
const { locale, availableLocales } = useLanguage();

const currentLanguageName = computed(() => {
  const current = availableLocales.find((lang) => lang.code === locale.value);
  return current?.name || "";
});
</script>
