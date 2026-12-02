import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  AppRoute,
  CategoryId,
  ExamResult,
  ExamSession,
  OptionKey,
  StoredState,
  UserSettings,
} from '../types/exam';
import { QUESTIONS_BY_CATEGORY, QUESTION_MAP } from '../data/questions';
import { createExamSession, evaluateExam } from '../domain/examEngine';
import {
  clearStoredState,
  createDefaultState,
  loadStoredState,
  saveStoredState,
} from '../services/storage';
import { getTranslations, type Translations } from '../i18n';

interface AppContextValue {
  state: StoredState;
  t: Translations;
  route: AppRoute;
  setRoute: (route: AppRoute) => void;
  bankInitialCategory: CategoryId | 'all';
  openBankCategory: (category: CategoryId | 'all') => void;
  selectedResultId: string | null;
  openExamResult: (resultId: string | null) => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  startNewExam: () => void;
  discardActiveExam: () => void;
  selectExamAnswer: (questionId: string, option: OptionKey) => void;
  setExamCurrentIndex: (index: number) => void;
  toggleExamFlag: (questionId: string) => void;
  tickExamElapsed: () => void;
  finishActiveExam: () => ExamResult | null;
  selectBankAnswer: (questionId: string, option: OptionKey) => void;
  clearBankAnswer: (questionId: string) => void;
  toggleBookmark: (questionId: string) => void;
  resetProgress: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredState>(() => loadStoredState());
  const [route, setRoute] = useState<AppRoute>('home');
  const [bankInitialCategory, setBankInitialCategory] = useState<CategoryId | 'all'>('all');
  const [selectedResultId, setSelectedResultId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    saveStoredState(state);
  }, [state]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    document.documentElement.setAttribute('lang', state.settings.language);
  }, [state.settings.theme, state.settings.language]);

  const t = useMemo(() => getTranslations(state.settings.language), [state.settings.language]);

  useEffect(() => {
    document.title = t.appName;
  }, [t.appName]);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const openBankCategory = useCallback((category: CategoryId | 'all') => {
    setBankInitialCategory(category);
    setRoute('bank');
  }, []);

  const openExamResult = useCallback((resultId: string | null) => {
    setSelectedResultId(resultId);
    setRoute('exam');
  }, []);

  const startNewExam = useCallback(() => {
    const session: ExamSession = createExamSession(QUESTIONS_BY_CATEGORY);
    setState((prev) => ({
      ...prev,
      activeExam: session,
    }));
    setSelectedResultId(null);
    setRoute('exam');
  }, []);

  const discardActiveExam = useCallback(() => {
    setState((prev) => ({
      ...prev,
      activeExam: null,
    }));
  }, []);

  const selectExamAnswer = useCallback((questionId: string, option: OptionKey) => {
    setState((prev) => {
      if (!prev.activeExam) {
        return prev;
      }
      if (prev.activeExam.lockedIds.includes(questionId)) {
        return prev;
      }
      const nextLocked =
        prev.settings.showAnswerAfterSelect && !prev.activeExam.lockedIds.includes(questionId)
          ? [...prev.activeExam.lockedIds, questionId]
          : prev.activeExam.lockedIds;

      return {
        ...prev,
        activeExam: {
          ...prev.activeExam,
          answers: {
            ...prev.activeExam.answers,
            [questionId]: option,
          },
          lockedIds: nextLocked,
        },
      };
    });
  }, []);

  const setExamCurrentIndex = useCallback((index: number) => {
    setState((prev) => {
      if (!prev.activeExam) {
        return prev;
      }
      const clamped = Math.max(0, Math.min(prev.activeExam.questionIds.length - 1, index));
      if (clamped === prev.activeExam.currentIndex) {
        return prev;
      }
      return {
        ...prev,
        activeExam: {
          ...prev.activeExam,
          currentIndex: clamped,
        },
      };
    });
  }, []);

  const toggleExamFlag = useCallback((questionId: string) => {
    setState((prev) => {
      if (!prev.activeExam) {
        return prev;
      }
      const exists = prev.activeExam.flaggedIds.includes(questionId);
      const nextFlagged = exists
        ? prev.activeExam.flaggedIds.filter((id) => id !== questionId)
        : [...prev.activeExam.flaggedIds, questionId];
      return {
        ...prev,
        activeExam: {
          ...prev.activeExam,
          flaggedIds: nextFlagged,
        },
      };
    });
  }, []);

  const tickExamElapsed = useCallback(() => {
    setState((prev) => {
      if (!prev.activeExam) {
        return prev;
      }
      return {
        ...prev,
        activeExam: {
          ...prev.activeExam,
          elapsedSeconds: prev.activeExam.elapsedSeconds + 1,
        },
      };
    });
  }, []);

  const finishActiveExam = useCallback((): ExamResult | null => {
    if (!state.activeExam) {
      return null;
    }
    const result = evaluateExam(state.activeExam, QUESTION_MAP);
    setState((prev) => {
      if (!prev.activeExam) {
        return prev;
      }
      return {
        ...prev,
        activeExam: null,
        examHistory: [result, ...prev.examHistory].slice(0, 50),
      };
    });
    setSelectedResultId(result.id);
    return result;
  }, [state.activeExam]);

  const selectBankAnswer = useCallback((questionId: string, option: OptionKey) => {
    setState((prev) => ({
      ...prev,
      bankProgress: {
        ...prev.bankProgress,
        answers: {
          ...prev.bankProgress.answers,
          [questionId]: option,
        },
      },
    }));
  }, []);

  const clearBankAnswer = useCallback((questionId: string) => {
    setState((prev) => {
      if (!(questionId in prev.bankProgress.answers)) {
        return prev;
      }
      const nextAnswers = { ...prev.bankProgress.answers };
      delete nextAnswers[questionId];
      return {
        ...prev,
        bankProgress: {
          ...prev.bankProgress,
          answers: nextAnswers,
        },
      };
    });
  }, []);

  const toggleBookmark = useCallback((questionId: string) => {
    setState((prev) => {
      const exists = prev.bankProgress.bookmarkedIds.includes(questionId);
      const nextBookmarks = exists
        ? prev.bankProgress.bookmarkedIds.filter((id) => id !== questionId)
        : [...prev.bankProgress.bookmarkedIds, questionId];
      return {
        ...prev,
        bankProgress: {
          ...prev.bankProgress,
          bookmarkedIds: nextBookmarks,
        },
      };
    });
  }, []);

  const resetProgress = useCallback(() => {
    clearStoredState();
    setState((prev) => ({
      ...createDefaultState(),
      settings: prev.settings,
    }));
    setSelectedResultId(null);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      t,
      route,
      setRoute,
      bankInitialCategory,
      openBankCategory,
      selectedResultId,
      openExamResult,
      settingsOpen,
      setSettingsOpen,
      updateSettings,
      startNewExam,
      discardActiveExam,
      selectExamAnswer,
      setExamCurrentIndex,
      toggleExamFlag,
      tickExamElapsed,
      finishActiveExam,
      selectBankAnswer,
      clearBankAnswer,
      toggleBookmark,
      resetProgress,
    }),
    [
      state,
      t,
      route,
      bankInitialCategory,
      openBankCategory,
      selectedResultId,
      openExamResult,
      settingsOpen,
      updateSettings,
      startNewExam,
      discardActiveExam,
      selectExamAnswer,
      setExamCurrentIndex,
      toggleExamFlag,
      tickExamElapsed,
      finishActiveExam,
      selectBankAnswer,
      clearBankAnswer,
      toggleBookmark,
      resetProgress,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
