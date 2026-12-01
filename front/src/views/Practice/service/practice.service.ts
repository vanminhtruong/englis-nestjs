import apiService from "../../../services/api.service";
import { refreshVocabularyLearningStatus } from "../../../composables/useVocabularyLearningStatus";
import { websocketService } from "../../../services/websocket.service";
import type { DateOption, PracticeMode as PracticeModeKey } from "../interface/practice.interface";

export function hasPracticeImage(vocabulary: { image?: unknown }): boolean {
  return typeof vocabulary.image === "string" && vocabulary.image.trim().length > 0;
}

export interface PracticeMode {
  id: string;
  key: PracticeModeKey | "practice_by_date";
  name: string;
  description: string;
  icon: string;
  color: string;
  isActive: boolean;
  sortOrder: number;
}

export class PracticeService {
  async getVocabulariesForPractice(
    limit: number | 'all' = 10,
    tabId?: string | null,
    practiceType?: PracticeModeKey,
    date?: string,
    previousFirstId?: string,
  ) {
    try {
      const response = await apiService.vocabulary.getForPractice(
        limit, tabId, practiceType, date, previousFirstId,
      );
      const data = practiceType === "image_guess"
        ? response.data.filter(hasPracticeImage)
        : response.data;
      return { success: true, data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || "Failed to load vocabularies",
      };
    }
  }

  async getAvailableDates(
    tabId?: string | null,
  ): Promise<{ success: boolean; data?: DateOption[]; error?: string }> {
    try {
      const response = await apiService.vocabulary.getByLearningDate(tabId);
      const dateOptions: DateOption[] = response.data.map((item: any) => ({
        date: item.date,
        count: item.count,
        formattedDate: new Date(item.date).toLocaleDateString("vi-VN", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
      }));
      return { success: true, data: dateOptions };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || "Failed to load available dates",
      };
    }
  }

  async getVocabulariesByDate(
    date: string,
    limit: number | 'all' = 10,
    tabId?: string | null,
    practiceType?: PracticeModeKey,
    previousFirstId?: string,
  ): Promise<{ success: boolean; data?: any[]; error?: string }> {
    // The server applies day, tab and mode filters before sampling the question limit.
    return this.getVocabulariesForPractice(limit, tabId, practiceType, date, previousFirstId);
  }

  // getPracticeModes() removed - practice modes are now hardcoded in usePracticeState.ts

  async submitPractice(data: any) {
    try {
      const response = await apiService.practice.submit(data);
      refreshVocabularyLearningStatus(data.vocabularyId);
      websocketService.emit("practice:completed", response.data);
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || "Failed to submit practice",
      };
    }
  }

  async saveIncomplete(data: any) {
    try {
      const response = await apiService.practice.saveIncomplete(data);
      for (const question of data.questions ?? []) refreshVocabularyLearningStatus(question.vocabularyId);
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || "Failed to save incomplete practice",
      };
    }
  }
}

export const practiceService = new PracticeService();
