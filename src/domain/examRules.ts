import type { CategoryId, LicenseClass } from '../types/exam';

export interface CategoryQuota {
  category: CategoryId;
  examQuestions: number;
  maxPoints: number;
  startIndex: number;
  endIndex: number;
}

export const CATEGORY_ORDER: CategoryId[] = ['operating', 'technical', 'regulations'];

export const PDF_BANKS: Record<CategoryId, { href: string; filename: string }> = {
  operating: {
    href: '/pdf/A-B-Sinifi-Isletme-Soru-Bankasi.pdf',
    filename: 'A-B-Sinifi-Isletme-Soru-Bankasi.pdf',
  },
  technical: {
    href: '/pdf/A-B-Sinifi-Teknik-Soru-Bankasi.pdf',
    filename: 'A-B-Sinifi-Teknik-Soru-Bankasi.pdf',
  },
  regulations: {
    href: '/pdf/A-B-Sinifi-Ulusal-ve-Uluslararasi-Duzenlenmeler-Soru-Bankasi.pdf',
    filename: 'A-B-Sinifi-Ulusal-ve-Uluslararasi-Duzenlenmeler-Soru-Bankasi.pdf',
  },
};

export const EXAM_RULES = {
  totalQuestions: 50,
  pointsPerQuestion: 2,
  maxScore: 100,
  classBMinScore: 60,
  classBMaxScore: 74,
  classAMinScore: 75,
  wrongPenalty: 0,
  quotas: {
    operating: {
      category: 'operating',
      examQuestions: 20,
      maxPoints: 40,
      startIndex: 0,
      endIndex: 19,
    },
    technical: {
      category: 'technical',
      examQuestions: 15,
      maxPoints: 30,
      startIndex: 20,
      endIndex: 34,
    },
    regulations: {
      category: 'regulations',
      examQuestions: 15,
      maxPoints: 30,
      startIndex: 35,
      endIndex: 49,
    },
  } as Record<CategoryId, CategoryQuota>,
} as const;

export function resolveLicenseClass(score: number): LicenseClass {
  if (score >= EXAM_RULES.classAMinScore) {
    return 'A';
  }
  if (score >= EXAM_RULES.classBMinScore) {
    return 'B';
  }
  return 'none';
}
