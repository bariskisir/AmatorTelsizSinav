import type {
  CategoryId,
  CategoryScore,
  ExamResult,
  ExamSession,
  OptionKey,
  Question,
} from '../types/exam';
import { CATEGORY_ORDER, EXAM_RULES, resolveLicenseClass } from './examRules';

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

export function createExamSession(
  questionsByCategory: Record<CategoryId, Question[]>,
  rng: () => number = Math.random,
): ExamSession {
  const selectedIds: string[] = [];

  for (const category of CATEGORY_ORDER) {
    const pool = questionsByCategory[category];
    const quota = EXAM_RULES.quotas[category].examQuestions;
    if (pool.length < quota) {
      throw new Error(`Insufficient questions in category "${category}": need ${quota}, have ${pool.length}`);
    }
    const picked = shuffleArray(pool, rng).slice(0, quota);
    for (const q of picked) {
      selectedIds.push(q.id);
    }
  }

  const now = new Date().toISOString();
  const suffix = Math.floor(rng() * 1_000_000)
    .toString(36)
    .padStart(4, '0');

  return {
    id: `exam-${Date.now()}-${suffix}`,
    startedAt: now,
    elapsedSeconds: 0,
    questionIds: selectedIds,
    answers: {},
    lockedIds: [],
    flaggedIds: [],
    currentIndex: 0,
  };
}

export function evaluateExam(
  session: ExamSession,
  questionMap: Record<string, Question>,
  finishedAt: string = new Date().toISOString(),
): ExamResult {
  const breakdown: Record<CategoryId, CategoryScore> = {
    operating: {
      total: 0,
      correct: 0,
      wrong: 0,
      unanswered: 0,
      points: 0,
      maxPoints: EXAM_RULES.quotas.operating.maxPoints,
    },
    technical: {
      total: 0,
      correct: 0,
      wrong: 0,
      unanswered: 0,
      points: 0,
      maxPoints: EXAM_RULES.quotas.technical.maxPoints,
    },
    regulations: {
      total: 0,
      correct: 0,
      wrong: 0,
      unanswered: 0,
      points: 0,
      maxPoints: EXAM_RULES.quotas.regulations.maxPoints,
    },
  };

  let totalCorrect = 0;
  let totalWrong = 0;
  let totalUnanswered = 0;

  for (const id of session.questionIds) {
    const question = questionMap[id];
    if (!question) {
      continue;
    }
    const bucket = breakdown[question.category];
    bucket.total += 1;

    const chosen: OptionKey | undefined = session.answers[id];
    if (!chosen) {
      bucket.unanswered += 1;
      totalUnanswered += 1;
    } else if (chosen === question.correctOption) {
      bucket.correct += 1;
      bucket.points += EXAM_RULES.pointsPerQuestion;
      totalCorrect += 1;
    } else {
      bucket.wrong += 1;
      totalWrong += 1;
    }
  }

  const score = totalCorrect * EXAM_RULES.pointsPerQuestion;

  return {
    id: session.id,
    startedAt: session.startedAt,
    finishedAt,
    elapsedSeconds: session.elapsedSeconds,
    questionIds: [...session.questionIds],
    answers: { ...session.answers },
    totalCorrect,
    totalWrong,
    totalUnanswered,
    score,
    licenseClass: resolveLicenseClass(score),
    categoryBreakdown: breakdown,
  };
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}
