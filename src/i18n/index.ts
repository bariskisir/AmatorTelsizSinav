import type { Language } from '../types/exam';
import type { Translations } from './types';
import { tr } from './tr';
import { en } from './en';

const DICTIONARIES: Record<Language, Translations> = {
  tr,
  en,
};

export function getTranslations(language: Language): Translations {
  return DICTIONARIES[language];
}

export function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const replacement = values[key];
    return replacement !== undefined ? String(replacement) : `{${key}}`;
  });
}

export type { Translations };
