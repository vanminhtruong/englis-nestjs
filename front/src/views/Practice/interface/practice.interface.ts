export interface PracticeQuestion {
  vocabularyId: string;
  word: string;
  partOfSpeech?: import('../../Vocabulary/utils/partOfSpeech').PartOfSpeech;
  synonyms?: import('../../Vocabulary/utils/synonyms').VocabularySynonym[];
  pronunciation: string;
  meaning: string;
  example?: string;
  image?: string;
  options?: string[];
}

export type PracticeMode =
  | "flashcard"
  | "multiple_choice"
  | "typing"
  | "listening"
  | "pronunciation"
  | "image_guess"
  | "ball_shooting"
  | "snake";

export interface DateOption {
  date: string;
  count: number;
  formattedDate: string;
}

export interface PracticeSession {
  mode: PracticeMode;
  questions: PracticeQuestion[];
  currentIndex: number;
  answers: Map<string, { answer: string; isCorrect: boolean; timeSpent: number }>;
  startTime: number;
}
