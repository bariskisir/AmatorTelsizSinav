import type {
  BankProgress,
  ExamResult,
  ExamSession,
  OptionKey,
  StoredState,
  UserSettings,
} from '../types/exam';

export const STORAGE_KEY = 'ham_radio_exam_state_v2';

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'dark',
  language: 'tr',
  autoAdvance: true,
  showAnswerAfterSelect: true,
};

export const DEFAULT_BANK_PROGRESS: BankProgress = {
  answers: {},
  bookmarkedIds: [],
};

export function createDefaultState(): StoredState {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    activeExam: null,
    examHistory: [],
    bankProgress: {
      answers: {},
      bookmarkedIds: [],
    },
  };
}

function isOptionKey(value: unknown): value is OptionKey {
  return value === 'a' || value === 'b' || value === 'c' || value === 'd';
}

function sanitizeAnswers(input: unknown): Record<string, OptionKey> {
  if (!input || typeof input !== 'object') {
    return {};
  }
  const output: Record<string, OptionKey> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (isOptionKey(value)) {
      output[key] = value;
    }
  }
  return output;
}

function sanitizeStringArray(input: unknown): string[] {
  if (!Array.isArray(input)) {
    return [];
  }
  return input.filter((item): item is string => typeof item === 'string');
}

function sanitizeSettings(input: unknown): UserSettings {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }
  const raw = input as Record<string, unknown>;
  return {
    theme: raw.theme === 'light' ? 'light' : 'dark',
    language: raw.language === 'en' ? 'en' : 'tr',
    autoAdvance: typeof raw.autoAdvance === 'boolean' ? raw.autoAdvance : DEFAULT_SETTINGS.autoAdvance,
    showAnswerAfterSelect:
      typeof raw.showAnswerAfterSelect === 'boolean'
        ? raw.showAnswerAfterSelect
        : DEFAULT_SETTINGS.showAnswerAfterSelect,
  };
}

function sanitizeActiveExam(input: unknown): ExamSession | null {
  if (!input || typeof input !== 'object') {
    return null;
  }
  const raw = input as Record<string, unknown>;
  const questionIds = sanitizeStringArray(raw.questionIds);
  if (typeof raw.id !== 'string' || questionIds.length === 0) {
    return null;
  }
  const currentIndex =
    typeof raw.currentIndex === 'number' && Number.isInteger(raw.currentIndex)
      ? Math.max(0, Math.min(questionIds.length - 1, raw.currentIndex))
      : 0;
  return {
    id: raw.id,
    startedAt: typeof raw.startedAt === 'string' ? raw.startedAt : new Date().toISOString(),
    elapsedSeconds: typeof raw.elapsedSeconds === 'number' && raw.elapsedSeconds >= 0 ? raw.elapsedSeconds : 0,
    questionIds,
    answers: sanitizeAnswers(raw.answers),
    lockedIds: sanitizeStringArray(raw.lockedIds),
    flaggedIds: sanitizeStringArray(raw.flaggedIds),
    currentIndex,
  };
}

function sanitizeExamHistory(input: unknown): ExamResult[] {
  if (!Array.isArray(input)) {
    return [];
  }
  return input.filter((item): item is ExamResult => {
    if (!item || typeof item !== 'object') {
      return false;
    }
    const raw = item as Record<string, unknown>;
    return (
      typeof raw.id === 'string' &&
      typeof raw.score === 'number' &&
      Array.isArray(raw.questionIds) &&
      typeof raw.categoryBreakdown === 'object' &&
      raw.categoryBreakdown !== null
    );
  });
}

export function loadStoredState(storage: Pick<Storage, 'getItem'> = window.localStorage): StoredState {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultState();
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return createDefaultState();
    }
    const rawBank = (parsed.bankProgress ?? {}) as Record<string, unknown>;
    return {
      version: 1,
      settings: sanitizeSettings(parsed.settings),
      activeExam: sanitizeActiveExam(parsed.activeExam),
      examHistory: sanitizeExamHistory(parsed.examHistory),
      bankProgress: {
        answers: sanitizeAnswers(rawBank.answers),
        bookmarkedIds: sanitizeStringArray(rawBank.bookmarkedIds),
      },
    };
  } catch {
    return createDefaultState();
  }
}

export function saveStoredState(
  state: StoredState,
  storage: Pick<Storage, 'setItem'> = window.localStorage,
): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    return;
  }
}

export function clearStoredState(storage: Pick<Storage, 'removeItem'> = window.localStorage): void {
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    return;
  }
}
