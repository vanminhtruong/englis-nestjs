import type { VocabularyLayout } from '../stores/auth.store'
import axios from "axios";
import { useAuthStore } from "../stores/auth.store";
import type { BackgroundPage, PresetBackground } from "../types/background-page";
import type { UserBackground } from "../types/user-background";
import type { SeasonalEvent } from "../utils/seasonalCalendar";

export interface SeasonalStateResponse {
  serverNow: number;
  nextSyncAt: number;
  active: { event: SeasonalEvent; eventId: string; startsAt: number; endsAt: number; status: "active"; activatedAt: number; endedAt: null } | null;
}
import { watch } from "vue";
import { BACKEND_URL_STORAGE_KEY } from "../utils/backendUrl";
import { backendOrigin, ensureBackendOrigin, usesRuntimeBackend } from "../utils/backendRuntime";

// The server address is built in now. Drop any address saved by the old
// "Tailscale connection" box so it can never override the built-in server.
try {
  localStorage.removeItem(BACKEND_URL_STORAGE_KEY);
} catch {
  /* storage unavailable */
}

// LAN builds use the HTTPS gateway on the same origin; no backend address is exposed.
export let API_URL = backendOrigin.value;
watch(backendOrigin, (next) => { API_URL = next; }, { flush: "sync" });

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  async (config) => {
    config.baseURL = await ensureBackendOrigin();
    const authStore = useAuthStore();
    if (authStore.token) {
      config.headers.Authorization = `Bearer ${authStore.token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor to handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Refresh routing after a transport failure. Never replay a mutation.
    if (usesRuntimeBackend && !axios.isCancel(error) && (!error.response || [502, 503, 504, 530].includes(error.response.status))) {
      void ensureBackendOrigin(true).catch(() => {});
    }
    if (error.response?.status === 401 && error.config?.baseURL === backendOrigin.value && !error.config?.url?.includes("/auth/login")) {
      const authStore = useAuthStore();
      authStore.clearAuth();
      // window.location.href = '/login'
    }
    return Promise.reject(error);
  },
);

export default {
  seasonal: {
    getState: () => apiClient.get<SeasonalStateResponse>("/seasonal/state", { timeout: 8000 }),
  },
  // Auth endpoints
  auth: {
    register: (data: any) => apiClient.post("/auth/register", data),
    login: (data: any) => apiClient.post("/auth/login", data),
    requestPasswordReset: (email: string) =>
      apiClient.post("/auth/forgot-password/request", { email }),
    resetPassword: (data: { email: string; code: string; password: string }) =>
      apiClient.post("/auth/forgot-password/reset", data),
    getProfile: (timeout?: number) => apiClient.get("/auth/me", { timeout }),
    changePassword: (data: { currentPassword: string; newPassword: string }) =>
      apiClient.put("/auth/password", data),
    updateTheme: (theme: string) => apiClient.put("/auth/theme", { theme }),
    updateVocabularyLayout: (layout: VocabularyLayout) => apiClient.put("/auth/layout", { layout }),
    updateCategoriesLayout: (layout: "grid" | "list") =>
      apiClient.put("/auth/categories-layout", { layout }),
    recalculateWords: () => apiClient.post("/auth/recalculate-words"),
    updateProfile: (data: any) => apiClient.put("/auth/profile", data),
    updateAccountMenuPins: (pins: (string | null)[], signal: AbortSignal) =>
      apiClient.put<{ id: string; accountMenuPins: (string | null)[] }>("/auth/profile", { accountMenuPins: pins }, { signal, timeout: 10000 }),
    exportData: () => apiClient.get("/auth/export", { responseType: "blob" }),
    importData: (formData: FormData) =>
      apiClient.post("/auth/import", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }),
  },

  // Data sharing (send my data to another account, answer incoming offers)
  dataShare: {
    send: (email: string) => apiClient.post("/data-share", { email }),
    getIncoming: () => apiClient.get("/data-share/incoming"),
    accept: (id: string) => apiClient.post(`/data-share/${id}/accept`),
    reject: (id: string) => apiClient.post(`/data-share/${id}/reject`),
    cancel: (id: string) => apiClient.delete(`/data-share/${id}`),
  },

  // Vocabulary endpoints
  tab: {
    getAll: () => apiClient.get("/vocabulary-tabs"),
    create: (data: { name: string; icon?: string | null; iconData?: string }) =>
      apiClient.post("/vocabulary-tabs", data),
    update: (id: string, data: { name?: string; icon?: string | null; iconData?: string }) =>
      apiClient.patch(`/vocabulary-tabs/${id}`, data),
    delete: (id: string) => apiClient.delete(`/vocabulary-tabs/${id}`),
    addVocabulary: (tabId: string, vocabularyId: string) =>
      apiClient.post(`/vocabulary-tabs/${tabId}/vocabularies/${vocabularyId}`),
    assignMany: (tabIds: string[], vocabularyIds: string[]) =>
      apiClient.post("/vocabulary-tabs/assign", { tabIds, vocabularyIds }),
    replaceForVocabulary: (vocabularyId: string, tabIds: string[]) =>
      apiClient.put(`/vocabulary-tabs/vocabularies/${vocabularyId}/tabs`, { tabIds }),
  },
  vocabulary: {
    getAll: (params?: {
      page?: number;
      limit?: number;
      search?: string;
      difficulty?: "easy" | "medium" | "hard";
      partOfSpeech?: string;
      tabId?: string;
      categoryIds?: string[];
      tags?: string[];
    }) => {
      const queryParams: any = { ...params };
      if (params?.categoryIds?.length) {
        queryParams.categoryIds = params.categoryIds.join(",");
      }
      if (params?.tags?.length) {
        queryParams.tags = params.tags.join(",");
      }
      return apiClient.get("/vocabulary", { params: queryParams });
    },
    checkDuplicate: (params: { word: string; meaning?: string; partOfSpeech?: string; excludeId?: string }, signal?: AbortSignal) => apiClient.get('/vocabulary/check-duplicate', { params, signal }),
    getById: (id: string) => apiClient.get(`/vocabulary/${id}`),
    create: (data: any) => apiClient.post("/vocabulary", data),
    selectSynonym: (id: string, selectedSynonym: string | null) => apiClient.patch<{id: string; selectedSynonym: string | null}>(`/vocabulary/${id}/selected-synonym`, { selectedSynonym }),
    update: (id: string, data: any) => apiClient.put(`/vocabulary/${id}`, data),
    delete: (id: string) => apiClient.delete(`/vocabulary/${id}`),
    toggleFavorite: (id: string) => apiClient.put(`/vocabulary/${id}/favorite`),
    togglePin: (id: string) => apiClient.patch(`/vocabulary/${id}/pin`),
    getFavorites: (params?: { page?: number; limit?: number }) =>
      apiClient.get("/vocabulary/favorites/list", { params }),
    getForPractice: (
      limit: number | 'all' = 10,
      tabId?: string | null,
      practiceType?: string,
      date?: string,
      previousFirstId?: string,
    ) =>
      apiClient.get("/vocabulary/practice", {
        params: { limit, tabId: tabId || undefined, practiceType, date, previousFirstId },
      }),
    getPracticeCount: (tabId?: string | null, practiceType?: string, date?: string) =>
      apiClient.get<{ count: number }>("/vocabulary/practice/count", { params: { tabId: tabId || undefined, practiceType, date } }),
    getByTags: (tags: string[]) => apiClient.get(`/vocabulary/tags?tags=${tags.join(",")}`),
    getByLearningDate: (tabId?: string | null, practiceType?: string) =>
      apiClient.get("/vocabulary/by-learning-date", {
        params: { tabId: tabId || undefined, practiceType },
      }),
    moveByLearningDate: (data: { fromDate: string; toDate: string; categoryId: string }) =>
      apiClient.post("/vocabulary/move-by-date", data),
    updateCategoryTopic: (data: { date: string; topic: string; icon?: string; color?: string }) =>
      apiClient.put("/vocabulary/category-topic/update", data),
    updateFilterState: (isExpanded: boolean) =>
      apiClient.patch("/vocabulary/settings/filter-state", { isExpanded }),
    updateAllTabHiddenState: (isHidden: boolean) =>
      apiClient.patch("/vocabulary/settings/all-tab-hidden", { isHidden }),
    updateActiveTabState: (
      tabId: string | null,
      overflow?: { previousTabId: string | null },
    ) =>
      apiClient.patch("/vocabulary/settings/active-tab", {
        tabId,
        ...(overflow ? { fromOverflow: true, previousTabId: overflow.previousTabId } : {}),
      }),
    getSettings: () => apiClient.get("/vocabulary/settings"),
    updateBackground: (
      id: string,
      data: { backgroundUrl?: string | null; animatedBackground?: string | null },
    ) => apiClient.patch(`/vocabulary/${id}/background`, data),
  },

  practice: {
    submit: (data: any) => apiClient.post("/practice/submit", data),
    // getModes removed - practice modes are now hardcoded in frontend
    saveIncomplete: (data: any) => apiClient.post("/practice/save-incomplete", data),
  },

  // History endpoints (unified history for all activities)
  history: {
    getAll: (params?: { page?: number; limit?: number; action?: string; from?: string }) => apiClient.get("/history", { params }),
    getStatistics: () => apiClient.get("/history/statistics"),
    delete: (id: string) => apiClient.delete(`/history/${id}`),
    getSelectionIds: (params: { action?: string; from?: string }) => apiClient.get<{ ids: string[] }>("/history/selection-ids", { params }),
    deleteMany: (ids: string[]) => apiClient.post("/history/delete-many", { ids }),
    deleteAll: () => apiClient.delete("/history/all"),
  },

  // Category endpoints
  category: {
    getAll: () => apiClient.get("/category"),
    bulk: (action: import("../views/Categories/interface/category.interface").CategoryBulkAction, ids: string[]) => apiClient.post<import("../views/Categories/interface/category.interface").CategoryBulkResult>("/category/bulk", { action, ids }),
    getPage: (params: import("../views/Categories/interface/category.interface").CategoryPageQuery) => apiClient.get<import("../views/Categories/interface/category.interface").CategoryPage>("/category/page", { params: { ...params, color: params.color || undefined } }),
    getWithVocabularies: (id: string) => apiClient.get(`/category/${id}/vocabularies`),
    create: (data: any) => apiClient.post("/category", data),
    update: (id: string, data: any) => apiClient.put(`/category/${id}`, data),
    delete: (id: string) => apiClient.delete(`/category/${id}`),
    togglePin: (id: string) => apiClient.patch(`/category/${id}/pin`),
  },

  // Tag endpoints
  tag: {
    getAll: () => apiClient.get("/tag"),
    getById: (id: string) => apiClient.get(`/tag/${id}`),
    create: (data: any) => apiClient.post("/tag", data),
    update: (id: string, data: any) => apiClient.put(`/tag/${id}`, data),
    delete: (id: string) => apiClient.delete(`/tag/${id}`),
  },

  // Voice endpoints
  voice: {
    getShared: () => apiClient.get<{ voices: { key: string; name: string; languageCode: string; gender: string; provider: string; isDefault: boolean; previewText?: string }[]; preferredKey: string; effectiveKey: string; preferredByLanguage?: Record<string,string> }>("/voice/shared", { timeout: 8000 }),
    speak: (text: string, voiceKey?: string, signal?: AbortSignal, rate?: number, prefetch?: boolean, cachedKey?: string, lang?: string) => apiClient.post<ArrayBuffer>("/voice/speak", { text, voiceKey, rate, prefetch, cachedKey, lang }, { responseType: "arraybuffer", timeout: 25000, signal }),
    getAll: () => apiClient.get("/voice"),
    setPreferred: (voiceKey: string) => apiClient.post("/voice/preferred", { voiceKey }),
  },

  // Background endpoints
  background: {
    getAll: (category?: string) =>
      apiClient.get("/backgrounds", { params: category ? { category } : {} }),
    getCategories: () => apiClient.get<{ value: string; label: string; icon: string }[]>("/backgrounds/categories"),
    getPage: (page: number, category: string, signal: AbortSignal) =>
      apiClient.get<BackgroundPage<PresetBackground>>("/backgrounds/page", {
        params: { page, category: category === "all" ? undefined : category }, signal,
      }),
    getMinePage: (page: number, signal: AbortSignal) =>
      apiClient.get<BackgroundPage<UserBackground>>("/backgrounds/mine/page", { params: { page }, signal }),
    getMine: () => apiClient.get<UserBackground[]>("/backgrounds/mine"),
    importMineFromUrl: (url: string) =>
      apiClient.post<UserBackground>("/backgrounds/mine/from-url", { url }),
    uploadMine: (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      return apiClient.post<UserBackground>("/backgrounds/mine", formData, {
        headers: { "Content-Type": undefined },
      });
    },
  },
};
