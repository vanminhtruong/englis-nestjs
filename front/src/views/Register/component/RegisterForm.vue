<template>
  <form @submit.prevent="emit('submit')" class="space-y-5 sm:space-y-6" novalidate>
    <div v-scroll-reveal class="relative group/field">
      <label
        class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
      >
        {{ t("register.fullName") }}
      </label>
      <div data-christmas-snow-bar="field" data-auth-form-field class="relative">
        <div
          data-auth-field-icon
          class="absolute left-1 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within/field:text-primary-500 transition-colors pointer-events-none"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
            />
          </svg>
        </div>
        <input
          :value="form.fullName"
          :aria-label="t('register.fullName')"
          @input="updateField('fullName', $event)"
          type="text"
          :placeholder="t('register.fullNamePlaceholder')"
          class="w-full pl-8 pr-4 py-3 rounded-xl border border-gray-300 dark:border-white/10 bg-white dark:bg-white/5 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
          required
        />
      </div>
    </div>

    <div v-scroll-reveal class="relative group/field">
      <label
        class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
      >
        {{ t("register.email") }}
      </label>
      <div data-christmas-snow-bar="field" data-auth-form-field class="relative">
        <div
          data-auth-field-icon
          class="absolute left-1 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within/field:text-primary-500 transition-colors pointer-events-none"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
        </div>
        <input
          :value="form.email"
          :aria-label="t('register.email')"
          @input="updateField('email', $event)"
          type="email"
          :placeholder="t('register.emailPlaceholder')"
          class="w-full pl-8 pr-4 py-3 rounded-xl border border-gray-300 dark:border-white/10 bg-white dark:bg-white/5 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
          required
        />
      </div>
    </div>

    <div v-scroll-reveal class="relative group/field">
      <label
        for="register-password"
        class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
      >
        {{ t("register.password") }}
      </label>
      <div data-christmas-snow-bar="field" data-auth-form-field data-auth-password class="relative">
        <div
          data-auth-field-icon
          class="absolute left-1 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within/field:text-primary-500 transition-colors pointer-events-none"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
            />
          </svg>
        </div>
        <input
          id="register-password"
          autocomplete="new-password"
          :value="form.password"
          :aria-label="t('register.password')"
          @input="updateField('password', $event)"
          :type="showPassword ? 'text' : 'password'"
          :placeholder="t('register.passwordPlaceholder')"
          class="w-full pl-8 pr-[44px] py-3 rounded-xl border border-gray-300 dark:border-white/10 bg-white dark:bg-white/5 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
          required
        />
        <AuthPasswordToggle
          input-id="register-password"
          :visible="showPassword"
          :label="showPassword ? t('register.hidePassword') : t('register.showPassword')"
          @toggle="showPassword = !showPassword"
        />
      </div>
    </div>

    <div v-scroll-reveal class="relative group/field">
      <label
        for="register-confirm-password"
        class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
      >
        {{ t("register.confirmPassword") }}
      </label>
      <div data-christmas-snow-bar="field" data-auth-form-field data-auth-password class="relative">
        <div
          data-auth-field-icon
          class="absolute left-1 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within/field:text-primary-500 transition-colors pointer-events-none"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
            />
          </svg>
        </div>
        <input
          id="register-confirm-password"
          autocomplete="new-password"
          :value="form.confirmPassword"
          :aria-label="t('register.confirmPassword')"
          @input="updateField('confirmPassword', $event)"
          :type="showConfirmPassword ? 'text' : 'password'"
          :placeholder="t('register.confirmPasswordPlaceholder')"
          class="w-full pl-8 pr-[44px] py-3 rounded-xl border border-gray-300 dark:border-white/10 bg-white dark:bg-white/5 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
          required
        />
        <AuthPasswordToggle
          input-id="register-confirm-password"
          :visible="showConfirmPassword"
          :label="showConfirmPassword ? t('register.hidePassword') : t('register.showPassword')"
          @toggle="showConfirmPassword = !showConfirmPassword"
        />
      </div>
    </div>

    <div
      v-if="error"
      class="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl"
    >
      <p class="text-red-600 dark:text-red-400 text-sm">{{ error }}</p>
    </div>

    <button v-scroll-reveal
      type="submit"
      :disabled="loading"
      class="w-full py-3 px-4 bg-gradient-to-r from-primary-500 to-secondary-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {{ loading ? "Loading..." : t("register.registerButton") }}
    </button>
  </form>
</template>

<script setup lang="ts">
import { ref } from "vue";
import AuthPasswordToggle from "@/components/auth/AuthPasswordToggle.vue";
import type { RegisterForm } from "../interface/register.interface";

const showPassword = ref(false);
const showConfirmPassword = ref(false);

const props = defineProps<{
  form: RegisterForm;
  loading: boolean;
  error: string | null;
  t: (key: string) => string;
}>();

const emit = defineEmits<{
  (e: "submit"): void;
  (e: "update:form", val: RegisterForm): void;
}>();

const updateField = (field: keyof RegisterForm, event: Event) => {
  const target = event.target as HTMLInputElement;
  emit("update:form", {
    ...props.form,
    [field]: target.value,
  });
};
</script>
