import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ALL_QUESTIONS,
  OPERATING_QUESTIONS,
  REGULATIONS_QUESTIONS,
  TECHNICAL_QUESTIONS,
} from '../data/questions';
import { PDF_BANKS } from '../domain/examRules';

const CORRUPT_CHAR_PATTERN = /[\u0120\u0121\u0122\u201f\u201e\u0440\u0492\u2017]/;
const VALID_OPTIONS = new Set(['a', 'b', 'c', 'd']);

describe('question bank data integrity', () => {
  it('contains exact official counts totaling 390 questions', () => {
    expect(OPERATING_QUESTIONS).toHaveLength(151);
    expect(TECHNICAL_QUESTIONS).toHaveLength(172);
    expect(REGULATIONS_QUESTIONS).toHaveLength(67);
    expect(ALL_QUESTIONS).toHaveLength(390);
  });

  it('has unique ids, fixed a-d options, valid answers, and clean Turkish encoding', () => {
    const seenIds = new Set<string>();
    for (const question of ALL_QUESTIONS) {
      expect(seenIds.has(question.id)).toBe(false);
      seenIds.add(question.id);
      expect(question.prompt.trim().length).toBeGreaterThan(5);
      expect(CORRUPT_CHAR_PATTERN.test(question.prompt)).toBe(false);
      expect(VALID_OPTIONS.has(question.correctOption)).toBe(true);
      expect(question.options.map((option) => option.key)).toEqual(['a', 'b', 'c', 'd']);

      for (const option of question.options) {
        const hasText = option.text.trim().length > 0;
        const hasImage = Boolean(option.image);
        expect(hasText || hasImage).toBe(true);
        expect(CORRUPT_CHAR_PATTERN.test(option.text)).toBe(false);
      }
    }
  });

  it('verifies every referenced diagram and downloadable PDF exists in public/', () => {
    const publicDir = path.resolve(process.cwd(), 'public');

    for (const question of ALL_QUESTIONS) {
      if (question.image) {
        const filePath = path.join(publicDir, question.image.replace(/^\//, ''));
        expect(fs.existsSync(filePath)).toBe(true);
      }
      for (const option of question.options) {
        if (option.image) {
          const filePath = path.join(publicDir, option.image.replace(/^\//, ''));
          expect(fs.existsSync(filePath)).toBe(true);
        }
      }
    }

    for (const pdf of Object.values(PDF_BANKS)) {
      const pdfPath = path.join(publicDir, pdf.href.replace(/^\//, ''));
      expect(fs.existsSync(pdfPath)).toBe(true);
    }
  });
});
