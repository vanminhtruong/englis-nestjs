<template>
  <div class="voice-settings-container">
    <!-- Voice configuration -->
    <div class="voice-configuration">
    <div class="settings-header">
      <div class="header-icon">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" y1="19" x2="12" y2="23" />
          <line x1="8" y1="23" x2="16" y2="23" />
        </svg>
      </div>
      <div class="header-text">
        <h2>{{ t("voiceSettings.defaultVoiceTitle") }}</h2>
        <p>{{ t("voiceSettings.defaultVoiceDescription") }}</p>
      </div>
    </div>

    <!-- Main Settings Card -->
    <div v-scroll-reveal class="settings-card">
      <!-- Language Selection -->
      <div class="form-group">
        <label class="form-label">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path
              d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"
            />
          </svg>
          {{ t("voiceSettings.language") }}
        </label>
        <div
          class="custom-dropdown"
          :class="{ 'is-open': langDropdownOpen }"
          v-click-outside="() => (langDropdownOpen = false)"
        >
          <button
            type="button"
            class="dropdown-trigger"
            :aria-expanded="langDropdownOpen"
            @click="langDropdownOpen = !langDropdownOpen; voiceDropdownOpen = false"
          >
            <span class="dropdown-selected-text">{{
              languages.find((l) => l.code === selectedLanguage)?.label ||
              selectedLanguage
            }}</span>
            <svg
              class="dropdown-chevron"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
          <Transition name="dropdown-fade">
            <div v-if="langDropdownOpen" class="dropdown-menu">
              <div class="dropdown-menu-inner scrollbar-thin">
                <button
                  type="button"
                  v-for="lang in languages"
                  :key="lang.code"
                  class="dropdown-option"
                  :class="{ 'is-active': selectedLanguage === lang.code }"
                  @click="
                    selectedLanguage = lang.code;
                    langDropdownOpen = false;
                  "
                >
                  <span
                    class="option-check"
                    v-if="selectedLanguage === lang.code"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="3"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                  <span class="option-check placeholder" v-else></span>
                  {{ lang.label }}
                </button>
              </div>
            </div>
          </Transition>
        </div>
      </div>

      <!-- Voice Selection -->
      <div class="form-group">
        <label class="form-label">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          </svg>
          {{ t("voiceSettings.voice") }}
        </label>
        <div
          class="custom-dropdown"
          :class="{ 'is-open': voiceDropdownOpen }"
          v-click-outside="() => (voiceDropdownOpen = false)"
        >
          <button
            type="button"
            class="dropdown-trigger"
            :aria-expanded="voiceDropdownOpen"
            :disabled="!filteredVoices.length"
            @click="voiceDropdownOpen = !voiceDropdownOpen; langDropdownOpen = false"
          >
            <span class="dropdown-selected-text">{{
              state.voices.find((v) => v.key === selectedVoiceKey)
                ?.displayName || selectedVoiceKey
            }}</span>
            <svg
              class="dropdown-chevron"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
          <Transition name="dropdown-fade">
            <div v-if="voiceDropdownOpen" class="dropdown-menu">
              <div class="dropdown-menu-inner scrollbar-thin">
                <button
                  type="button"
                  v-for="voice in filteredVoices"
                  :key="voice.key"
                  class="dropdown-option"
                  :class="{ 'is-active': selectedVoiceKey === voice.key }"
                  @click="
                    selectVoice(voice.key);
                    voiceDropdownOpen = false;
                  "
                >
                  <span
                    class="option-check"
                    v-if="selectedVoiceKey === voice.key"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="3"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                  <span class="option-check placeholder" v-else></span>
                  {{ voice.displayName }}
                </button>
              </div>
            </div>
          </Transition>
        </div>
      </div>

      <p v-if="legacyPreference" class="text-sm leading-relaxed text-gray-600 dark:text-gray-400" data-shared-voice-fallback>{{ t("voiceSettings.sharedFallback", { previous: legacyPreference, current: state.voices.find(v => v.key === selectedVoiceKey)?.displayName || "" }) }}</p>
      <p v-if="state.voices.find(v=>v.key===selectedVoiceKey)?.provider === 'edge'" class="text-sm leading-relaxed text-gray-600 dark:text-gray-400">{{ t("voiceSettings.onlineNotice") }}</p>
      <!-- Action Buttons -->
      <div class="action-buttons">
        <button
          type="button"
          @click="handlePreview"
          :disabled="!selectedVoiceKey"
          class="btn btn-preview"
          :class="{ 'is-playing': isPlaying }"
        >
          <svg
            v-if="!isPlaying"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
          <svg
            v-else
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <rect x="6" y="4" width="4" height="16" />
            <rect x="14" y="4" width="4" height="16" />
          </svg>
          <span>{{ t(isPlaying ? "voiceSettings.stopPreview" : "voiceSettings.preview") }}</span>
        </button>

        <button type="button" data-seasonal-primary :disabled="!selectedVoiceKey" @click="handleSave" class="btn btn-save">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path
              d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"
            />
            <polyline points="17 21 17 13 7 13 7 21" />
            <polyline points="7 3 7 8 15 8" />
          </svg>
          <span>{{ t("voiceSettings.save") }}</span>
        </button>
      </div>
    </div>

    </div>

    <!-- Shared voice library -->
    <div class="browser-voices-section">
      <div v-scroll-reveal class="section-header">
        <div class="section-icon">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
            <line x1="8" y1="21" x2="16" y2="21" />
            <line x1="12" y1="17" x2="12" y2="21" />
          </svg>
        </div>
        <div>
          <h3>{{ t("voiceSettings.sharedVoicesTitle") }}</h3>
          <p>{{ t("voiceSettings.sharedVoicesDescription") }}</p>
        </div>
      </div>

      <div v-if="loadingVoices && !state.voices.length" class="empty-state" role="status">
        {{ t("voiceSettings.loadingVoices") }}
      </div>

      <div v-else-if="!state.voices.length" class="empty-state">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M8 15h8" />
          <circle cx="9" cy="9" r="1" fill="currentColor" />
          <circle cx="15" cy="9" r="1" fill="currentColor" />
        </svg>
        <span>{{ t("voiceSettings.sharedUnavailable") }}</span>
        <button type="button" class="accent-filter" @click="loadSharedVoices">
          {{ t("voiceSettings.reloadVoices") }}
        </button>
      </div>

      <div v-else class="voice-library-content">
        <div class="accent-filters" role="group" :aria-label="t('voiceSettings.language')">
          <button
            v-for="accent in languages"
            :key="accent.code"
            type="button"
            class="accent-filter"
            data-seasonal-tab
            :aria-pressed="selectedLanguage === accent.code"
            @click="selectedLanguage = accent.code"
          >{{ accent.label }}</button>
        </div>
        <div class="voices-grid scrollbar-custom" tabindex="0" role="region" :aria-label="t('voiceSettings.sharedVoicesTitle')">
        <div v-scroll-reveal
          v-for="voice in filteredVoices"
          :key="voice.key"
          class="voice-card"
          :class="{ 'is-selected': selectedVoiceKey === voice.key }"
          :data-voice-key="voice.key"
        >
          <button type="button" class="voice-info" :aria-pressed="selectedVoiceKey === voice.key" @click="selectAndPreviewVoice(voice)">
            <span class="voice-name">{{ voice.displayName }}</span>
            <span class="voice-meta">
              <span class="voice-lang">{{ accentLabel(voice.languageCode) }}</span>
              <span v-if="voice.gender === 'male' || voice.gender === 'female'" class="voice-lang">
                {{ t(voice.gender === "male" ? "voiceSettings.maleVoice" : "voiceSettings.femaleVoice") }}
              </span>
              <span class="voice-type" :class="voice.provider !== 'server' ? 'neural' : 'remote'">
                {{ t(voice.provider !== "server" ? "voiceSettings.neuralBadge" : "voiceSettings.sharedBadge") }}
              </span>
            </span>
          </button>
          <button
            type="button"
            @click="previewVoice(voice)"
            class="voice-preview-btn"
            :class="{ 'is-playing': previewingKey === voice.key }"
            :aria-pressed="previewingKey === voice.key"
            :aria-label="t(previewingKey === voice.key ? 'voiceSettings.stopPreview' : 'voiceSettings.preview') + ' · ' + voice.displayName"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <rect v-if="previewingKey === voice.key" x="6" y="6" width="12" height="12" rx="2" />
              <polygon v-else points="5 3 19 12 5 21 5 3" />
            </svg>
          </button>
        </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, onUnmounted } from "vue";
import { stopSpeech } from "../../../composables/usePreferredVoice";
import type { VoiceViewModel } from "../interface/voice-settings.interface";
import { useI18n } from "vue-i18n";
import apiService from "../../../services/api.service";
import { useVoiceSettingsState } from "../composable/manager-state/useVoiceSettingsState";
import { useVoiceSettingsHandle } from "../composable/manager-handle/useVoiceSettingsHandle";

const { t } = useI18n();

const {
  state,
  setVoices,
  setSelectedVoiceKey,
  setSelectedLanguage,
  setLanguages,
} = useVoiceSettingsState();
const { handlePreviewVoice, handleSavePreferredVoice } =
  useVoiceSettingsHandle();

const previewingKey = ref("");
const loadingVoices = ref(true);
const isPlaying = computed(() => previewingKey.value !== "" && previewingKey.value === selectedVoiceKey.value);
const langDropdownOpen = ref(false);
const voiceDropdownOpen = ref(false);

// v-click-outside directive
const vClickOutside = {
  mounted(el: HTMLElement, binding: { value: () => void }) {
    (el as any).__clickOutsideHandler__ = (event: MouseEvent) => {
      if (!el.contains(event.target as Node)) {
        binding.value();
      }
    };
    document.addEventListener("mousedown", (el as any).__clickOutsideHandler__);
  },
  unmounted(el: HTMLElement) {
    document.removeEventListener(
      "mousedown",
      (el as any).__clickOutsideHandler__
    );
  },
};

const selectedLanguage = computed({
  get: () => state.selectedLanguage,
  set: (val: string) => {
    setSelectedLanguage(val);
    const candidates=state.voices.filter(v=>!val||v.languageCode===val);
    const key=val ? preferredByLanguage.value[val.split("-")[0] || val] : lastSavedKey.value;
    const match=candidates.find(v=>v.key===key);
    if(match) setSelectedVoiceKey(match.key);
    else if(!candidates.some(v=>v.key===state.selectedVoiceKey)) setSelectedVoiceKey(candidates[0]?.key||"");
  },
});

const selectedVoiceKey = computed({
  get: () => state.selectedVoiceKey,
  set: (val: string) => setSelectedVoiceKey(val),
});

function accentLabel(code: string) {
  if (!code) return t("voiceSettings.allAccents");
  if (code === "en-US") return t("voiceSettings.usAccent");
  if (code === "en-GB") return t("voiceSettings.ukAccent");
  if (code === "zh-CN") return t("voiceSettings.chineseAccent");
  if (code === "ko-KR") return t("voiceSettings.koreanAccent");
  if (code === "vi-VN") return t("voiceSettings.vietnameseAccent");
  return code;
}

const languages = computed(() => [
  { code: "", label: accentLabel("") },
  ...state.languages.map(({ code }) => ({ code, label: accentLabel(code) })),
]);
const filteredVoices = computed(() =>
  state.voices.filter(
    (v) => !state.selectedLanguage || v.languageCode === state.selectedLanguage
  )
);

const legacyPreference = ref("");
const preferredByLanguage = ref<Record<string,string>>({});
const lastSavedKey = ref("");
let mounted = true;
let refreshVersion = 0;
let selectionVersion = 0;

async function loadSharedVoices() {
  const version = ++refreshVersion;
  const selection = selectionVersion;
  loadingVoices.value = true;
  try {
    const { data } = await apiService.voice.getShared();
    if (!mounted || version !== refreshVersion || selection !== selectionVersion) return;
    setVoices(data.voices.map(v => ({
      id: v.key, key: v.key, displayName: v.name, languageCode: v.languageCode,
      provider: v.provider, gender: v.gender, previewText: v.previewText,
    })));
    setLanguages([...new Set(data.voices.map(v => v.languageCode))].map(code => ({ code, label: code })));
    preferredByLanguage.value=data.preferredByLanguage||{};
    lastSavedKey.value=data.effectiveKey;
    setSelectedVoiceKey(data.effectiveKey);
    legacyPreference.value = data.preferredKey && data.preferredKey !== data.effectiveKey ? data.preferredKey : "";
  } catch {
    // Keep the catalog available if a preference refresh fails.
  } finally {
    if (mounted && version === refreshVersion) loadingVoices.value = false;
  }
}

onMounted(() => { setSelectedLanguage(""); void loadSharedVoices(); });
onUnmounted(() => { mounted = false; if (previewingKey.value) stopSpeech(); });

function previewVoice(voice: VoiceViewModel) {
  const wasPlaying = previewingKey.value === voice.key;
  if (previewingKey.value) stopSpeech();
  if (wasPlaying) return;
  previewingKey.value = voice.key;
  handlePreviewVoice(voice, () => { if (mounted) previewingKey.value = ""; });
}

function handlePreview() {
  const voice = state.voices.find(v => v.key === state.selectedVoiceKey);
  if (voice) previewVoice(voice);
}

async function handleSave() {
  const key = state.selectedVoiceKey;
  if (!key) return;
  const selection = ++selectionVersion;
  const saved = await handleSavePreferredVoice(key);
  if (!mounted || selection !== selectionVersion) return;
  if (saved) {
    legacyPreference.value = "";
    lastSavedKey.value=key;
    const voice=state.voices.find(v=>v.key===key);
    if(voice) preferredByLanguage.value={...preferredByLanguage.value,[voice.languageCode.split("-")[0] || voice.languageCode]:key};
  }
  else await loadSharedVoices();
}

function selectVoice(key: string) {
  setSelectedVoiceKey(key);
  void handleSave();
}

function selectAndPreviewVoice(voice: VoiceViewModel) {
  if (lastSavedKey.value !== voice.key) selectVoice(voice.key);
  previewVoice(voice);
}

</script>

<style scoped>
.voice-settings-container {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 24px;
  min-width: 0;
}

.voice-configuration {
  position: relative;
  z-index: 2;
  min-width: 0;
  display: grid;
  gap: 16px;
}

/* Header Styles */
.settings-header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px;
  background: linear-gradient(
    135deg,
    rgba(99, 102, 241, 0.1) 0%,
    rgba(139, 92, 246, 0.1) 100%
  );
  border-radius: 20px;
  border: 1px solid rgba(99, 102, 241, 0.2);
}

.header-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  border-radius: 16px;
  color: white;
  flex-shrink: 0;
}

.header-icon svg {
  width: 24px;
  height: 24px;
}

.header-text {
  min-width: 0;
}

.header-text h2 {
  font-size: 1.25rem;
  font-weight: 700;
  color: #f3f4f6;
  margin: 0 0 4px 0;
}

.header-text p {
  font-size: 0.875rem;
  color: #9ca3af;
  margin: 0;
}

/* Settings Card */
.settings-card {
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 20px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 18px;
  min-width: 0;
  position: relative;
  z-index: 10;
}

.settings-card > p,
.settings-card > .action-buttons {
  grid-column: 1 / -1;
}

/* Form Group */
.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.form-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
  font-weight: 600;
  color: #d1d5db;
}

.form-label svg {
  width: 16px;
  height: 16px;
  color: #8b5cf6;
}

/* Custom Dropdown */
.custom-dropdown {
  position: relative;
  width: 100%;
  min-width: 0;
}

.custom-dropdown.is-open {
  z-index: 20;
}

.dropdown-trigger {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 48px;
  padding: 11px 14px;
  font-size: 0.9375rem;
  font-weight: 500;
  color: #f3f4f6;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  outline: none;
  cursor: pointer;
  transition: all 0.25s ease;
  text-align: left;
}

.dropdown-trigger:hover {
  border-color: rgba(139, 92, 246, 0.5);
  background: rgba(0, 0, 0, 0.4);
}

.custom-dropdown.is-open .dropdown-trigger {
  border-color: #8b5cf6;
  box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.2);
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
}

.dropdown-selected-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dropdown-chevron {
  width: 18px;
  height: 18px;
  color: #9ca3af;
  flex-shrink: 0;
  transition: transform 0.25s ease;
}

.custom-dropdown.is-open .dropdown-chevron {
  transform: rotate(180deg);
  color: #a78bfa;
}

.dropdown-menu {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  z-index: 100;
  background: #1c1c2e;
  border: 1px solid #8b5cf6;
  border-top: none;
  border-bottom-left-radius: 12px;
  border-bottom-right-radius: 12px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(139, 92, 246, 0.1);
  overflow: hidden;
}

.dropdown-menu-inner {
  max-height: 220px;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  padding: 6px;
}





.dropdown-option {
  display: flex;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  text-align: start;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  font-size: 0.875rem;
  font-weight: 500;
  color: #d1d5db;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.dropdown-option:hover {
  background: rgba(139, 92, 246, 0.15);
  color: #f3f4f6;
}

.dropdown-option.is-active {
  background: rgba(139, 92, 246, 0.2);
  color: #c4b5fd;
  font-weight: 600;
}

.option-check {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  color: #a78bfa;
}

.option-check svg {
  width: 13px;
  height: 13px;
}

.option-check.placeholder {
  width: 18px;
  height: 18px;
}

/* Dropdown fade transition */
.dropdown-fade-enter-active,
.dropdown-fade-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
  transform-origin: top;
}

.dropdown-fade-enter-from,
.dropdown-fade-leave-to {
  opacity: 0;
  transform: scaleY(0.92);
}

/* Action Buttons */
.action-buttons {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 6px;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 0;
  min-height: 48px;
  padding: 12px;
  text-align: center;
  line-height: 1.35;
  font-size: 0.9375rem;
  font-weight: 600;
  border-radius: 12px;
  border: none;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.btn svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.btn span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.btn-preview {
  flex: 1;
  background: rgba(255, 255, 255, 0.08);
  color: #f3f4f6;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.btn-preview:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(139, 92, 246, 0.5);
  transform: translateY(-2px);
}

.btn-preview.is-playing {
  background: rgba(139, 92, 246, 0.2);
  border-color: #8b5cf6;
}

.btn-save {
  flex: 1;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  color: white;
  box-shadow: 0 4px 16px rgba(99, 102, 241, 0.3);
}

.btn-save:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 24px rgba(99, 102, 241, 0.4);
}

/* Browser Voices Section */
.browser-voices-section {
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 20px;
  min-width: 0;
  position: relative;
  z-index: 1;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 20px;
}

.section-header > div:last-child {
  min-width: 0;
}

.section-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  background: rgba(139, 92, 246, 0.15);
  border-radius: 12px;
  color: #a78bfa;
  flex-shrink: 0;
}

.section-icon svg {
  width: 22px;
  height: 22px;
}

.section-header h3 {
  font-size: 1.125rem;
  font-weight: 600;
  color: #f3f4f6;
  margin: 0 0 4px 0;
}

.section-header p {
  font-size: 0.8125rem;
  color: #9ca3af;
  margin: 0;
}

/* Empty State */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  color: #6b7280;
  gap: 12px;
}

.empty-state svg {
  width: 48px;
  height: 48px;
  opacity: 0.5;
}

/* Voices Grid */
.voices-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 16.5rem), 1fr));
  gap: 10px;
  max-height: clamp(16rem, 60vh, 36rem);
  max-height: clamp(16rem, 60dvh, 36rem);
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior-y: contain;
  align-content: start;
  scrollbar-gutter: stable;
  padding: 4px 8px 4px 4px;
}

.voice-library-content {
  min-width: 0;
}





.accent-filters {
  @apply mb-4 flex flex-wrap gap-2;
  align-items: center;
}

.accent-filter {
  @apply rounded-xl border border-black/10 px-3 py-2 text-sm font-semibold text-black/75
    transition-colors hover:bg-black/5 dark:border-white/20 dark:text-white/90 dark:hover:bg-white/10;
}

.accent-filter[aria-pressed="true"] {
  @apply border-primary-300 bg-primary-50 text-primary-900 dark:border-primary-600 dark:bg-primary-500/20 dark:text-primary-200;
}

.accent-filter:focus-visible,
.voice-info:focus-visible,
.voice-preview-btn:focus-visible,
.dropdown-option:focus-visible {
  @apply outline outline-2 outline-offset-2 outline-primary-500;
}

/* Voice Card */
.voice-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
  min-height: 80px;
  padding: 12px;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.25s ease;
}

.voice-card:hover {
  background: rgba(139, 92, 246, 0.1);
  border-color: rgba(139, 92, 246, 0.3);
  transform: translateY(-2px);
}

.voice-card.is-selected {
  background: rgba(139, 92, 246, 0.15);
  border-color: #8b5cf6;
}

.voice-info {
  flex: 1;
  min-width: 0;
  text-align: left;
  align-self: stretch;
  display: flex;
  flex-direction: column;
  justify-content: center;
  border-radius: 0.5rem;
}

.voice-info .voice-name {
  display: block;
}

.voice-name {
  font-size: 0.875rem;
  font-weight: 600;
  color: #e5e7eb;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.voice-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  margin-top: 4px;
}

.voice-lang {
  font-size: 0.75rem;
  color: #9ca3af;
}

.voice-type {
  font-size: 0.625rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 2px 6px;
  border-radius: 4px;
}

.voice-type.neural {
  @apply bg-primary-50 text-primary-800 dark:bg-primary-500/20 dark:text-primary-200;
}

.voice-preview-btn.is-playing {
  @apply bg-primary-700 text-white;
}

.voice-type.remote {
  background: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
}

.voice-preview-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background: rgba(139, 92, 246, 0.2);
  border: none;
  border-radius: 10px;
  color: #a78bfa;
  cursor: pointer;
  transition: all 0.25s ease;
  flex-shrink: 0;
  margin-left: 0;
}

.voice-preview-btn:hover {
  background: #8b5cf6;
  color: white;
  transform: scale(1.1);
}

.voice-preview-btn svg {
  width: 16px;
  height: 16px;
}

/* Light mode */
:root:not(.dark) .header-text h2,
html:not(.dark) .header-text h2 {
  color: #1f2937;
}

:root:not(.dark) .header-text p,
html:not(.dark) .header-text p,
:root:not(.dark) .section-header p,
html:not(.dark) .section-header p {
  color: #6b7280;
}

:root:not(.dark) .settings-card,
html:not(.dark) .settings-card,
:root:not(.dark) .browser-voices-section,
html:not(.dark) .browser-voices-section {
  background: rgba(255, 255, 255, 0.8);
  border-color: rgba(0, 0, 0, 0.1);
}

:root:not(.dark) .dropdown-trigger,
html:not(.dark) .dropdown-trigger {
  background: rgba(255, 255, 255, 0.9);
  color: #1f2937;
  border-color: rgba(0, 0, 0, 0.15);
}

:root:not(.dark) .dropdown-menu,
html:not(.dark) .dropdown-menu {
  background: #ffffff;
  border-color: #8b5cf6;
}

:root:not(.dark) .dropdown-option,
html:not(.dark) .dropdown-option {
  color: #374151;
}

:root:not(.dark) .dropdown-option:hover,
html:not(.dark) .dropdown-option:hover {
  background: rgba(139, 92, 246, 0.1);
  color: #1f2937;
}

:root:not(.dark) .dropdown-selected-text,
html:not(.dark) .dropdown-selected-text {
  color: #1f2937;
}

:root:not(.dark) .voice-card,
html:not(.dark) .voice-card {
  background: rgba(0, 0, 0, 0.03);
}

:root:not(.dark) .voice-name,
html:not(.dark) .voice-name {
  color: #374151;
}

:root:not(.dark) .form-label,
html:not(.dark) .form-label {
  color: #374151;
}

:root:not(.dark) .section-header h3,
html:not(.dark) .section-header h3 {
  color: #1f2937;
}

:root:not(.dark) .btn-preview,
html:not(.dark) .btn-preview {
  background: rgba(0, 0, 0, 0.05);
  color: #374151;
  border-color: rgba(0, 0, 0, 0.1);
}

/* Responsive layout; all theme rules above remain unchanged. */
@media (min-width: 640px) and (max-width: 1023px) {
  .settings-card {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .action-buttons {
    justify-self: end;
    width: min(100%, 24rem);
  }
}

@media (min-width: 1024px) {
  .voice-settings-container {
    grid-template-columns: minmax(19rem, 0.85fr) minmax(0, 1.65fr);
    align-items: stretch;
    min-height: clamp(25rem, 52vh, 29rem);
    min-height: clamp(25rem, 52dvh, 29rem);
  }
  .voice-configuration {
    grid-template-rows: auto 1fr;
  }
  .settings-card {
    display: flex;
    flex-direction: column;
  }
  .action-buttons {
    margin-top: auto;
  }
  .browser-voices-section {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .section-header,
  .accent-filters {
    flex-shrink: 0;
  }
  .voice-library-content {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
  .voices-grid {
    /* The catalog fills the shared row without making that row grow. */
    flex: 1 1 0;
    contain: size;
    min-height: 12rem;
    max-height: none;
  }
  .empty-state {
    flex: 1;
    text-align: center;
  }
}

@media (max-width: 639px) {
  .voice-settings-container {
    gap: 16px;
  }
  .voice-configuration {
    gap: 12px;
  }
  .settings-header,
  .settings-card,
  .browser-voices-section {
    padding: 16px;
    border-radius: 16px;
  }
  .section-header {
    margin-bottom: 16px;
  }
  .voices-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 399px) {
  .action-buttons {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
