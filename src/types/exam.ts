export type CategoryId = 'operating' | 'technical' | 'regulations';

export type OptionKey = 'a' | 'b' | 'c' | 'd';

export type LicenseClass = 'A' | 'B' | 'none';

export type ThemeMode = 'dark' | 'light';

export type Language = 'tr' | 'en';

export type AppRoute = 'home' | 'bank' | 'exam' | 'guide';

export interface QuestionOption {
  key: OptionKey;
  text: string;
  image?: string;
}

export interface Question {
  id: string;
  number: number;
  category: CategoryId;
  prompt: string;
  options: QuestionOption[];
  correctOption: OptionKey;
  image?: string;
}

export interface UserSettings {
  theme: ThemeMode;
  language: Language;
  autoAdvance: boolean;
  showAnswerAfterSelect: boolean;
}

export interface CategoryScore {
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  points: number;
  maxPoints: number;
}

export interface ExamSession {
  id: string;
  startedAt: string;
  elapsedSeconds: number;
  questionIds: string[];
  answers: Record<string, OptionKey>;
  lockedIds: string[];
  flaggedIds: string[];
  currentIndex: number;
}

export interface ExamResult {
  id: string;
  startedAt: string;
  finishedAt: string;
  elapsedSeconds: number;
  questionIds: string[];
  answers: Record<string, OptionKey>;
  totalCorrect: number;
  totalWrong: number;
  totalUnanswered: number;
  score: number;
  licenseClass: LicenseClass;
  categoryBreakdown: Record<CategoryId, CategoryScore>;
}

export interface BankProgress {
  answers: Record<string, OptionKey>;
  bookmarkedIds: string[];
}

export interface StoredState {
  version: 1;
  settings: UserSettings;
  activeExam: ExamSession | null;
  examHistory: ExamResult[];
  bankProgress: BankProgress;
}
