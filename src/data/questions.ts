import operatingRaw from './operating.json';
import technicalRaw from './technical.json';
import regulationsRaw from './regulations.json';
import type { CategoryId, Question } from '../types/exam';

export const OPERATING_QUESTIONS = operatingRaw as Question[];
export const TECHNICAL_QUESTIONS = technicalRaw as Question[];
export const REGULATIONS_QUESTIONS = regulationsRaw as Question[];

export const QUESTIONS_BY_CATEGORY: Record<CategoryId, Question[]> = {
  operating: OPERATING_QUESTIONS,
  technical: TECHNICAL_QUESTIONS,
  regulations: REGULATIONS_QUESTIONS,
};

export const ALL_QUESTIONS: Question[] = [
  ...OPERATING_QUESTIONS,
  ...TECHNICAL_QUESTIONS,
  ...REGULATIONS_QUESTIONS,
];

export const QUESTION_MAP: Record<string, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((question) => [question.id, question]),
);
