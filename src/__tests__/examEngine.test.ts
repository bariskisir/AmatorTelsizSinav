import { describe, expect, it } from 'vitest';
import { QUESTIONS_BY_CATEGORY, QUESTION_MAP } from '../data/questions';
import { createExamSession, evaluateExam } from '../domain/examEngine';
import { EXAM_RULES, resolveLicenseClass } from '../domain/examRules';
import type { OptionKey } from '../types/exam';

function createSeededRng(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe('exam engine and scoring rules', () => {
  it('generates 50 unique questions matching 20 operating, 15 technical, and 15 regulations', () => {
    const session = createExamSession(QUESTIONS_BY_CATEGORY, createSeededRng(42));
    expect(session.questionIds).toHaveLength(EXAM_RULES.totalQuestions);
    expect(new Set(session.questionIds).size).toBe(50);

    const counts = { operating: 0, technical: 0, regulations: 0 };
    for (const id of session.questionIds) {
      const question = QUESTION_MAP[id];
      counts[question.category] += 1;
      expect(question.options.map((opt) => opt.key)).toEqual(['a', 'b', 'c', 'd']);
    }

    expect(counts).toEqual({ operating: 20, technical: 15, regulations: 15 });
  });

  it('awards 2 points per correct answer with zero penalty for wrong or blank answers', () => {
    const session = createExamSession(QUESTIONS_BY_CATEGORY, createSeededRng(7));
    const wrongOption = (correct: OptionKey): OptionKey => (correct === 'a' ? 'b' : 'a');

    for (let i = 0; i < 38; i += 1) {
      const id = session.questionIds[i];
      session.answers[id] = QUESTION_MAP[id].correctOption;
    }
    for (let i = 38; i < 45; i += 1) {
      const id = session.questionIds[i];
      session.answers[id] = wrongOption(QUESTION_MAP[id].correctOption);
    }

    const result = evaluateExam(session, QUESTION_MAP);
    expect(result.totalCorrect).toBe(38);
    expect(result.totalWrong).toBe(7);
    expect(result.totalUnanswered).toBe(5);
    expect(result.score).toBe(76);
    expect(result.licenseClass).toBe('A');
    expect(result.categoryBreakdown.operating.points).toBe(40);
    expect(result.categoryBreakdown.technical.points).toBe(30);
    expect(result.categoryBreakdown.regulations.points).toBe(6);
  });

  it('classifies license thresholds accurately across all boundaries', () => {
    expect(resolveLicenseClass(0)).toBe('none');
    expect(resolveLicenseClass(58)).toBe('none');
    expect(resolveLicenseClass(59)).toBe('none');
    expect(resolveLicenseClass(60)).toBe('B');
    expect(resolveLicenseClass(74)).toBe('B');
    expect(resolveLicenseClass(75)).toBe('A');
    expect(resolveLicenseClass(76)).toBe('A');
    expect(resolveLicenseClass(100)).toBe('A');
  });
});
