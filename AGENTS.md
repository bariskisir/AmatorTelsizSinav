# AGENTS.md

Engineering guidelines and repository map for AI coding agents working on **Ham Radio Exam Practice** (`ham-radio-exam-practice`).

## Project Overview

A 100% client-side Turkish Amateur Radio (Class A & B) exam preparation web application built with **React 19**, **TypeScript**, **Vite**, and **Sass**. All state persists strictly in `window.localStorage` with no backend dependencies.

## Strict Coding Rules

1. **English-only source code:** Every file path, component, symbol, type, CSS class name, SCSS variable, test name, and script must be written in English.
2. **Zero comments in source code:** Do not add `//`, `/* ... */`, or `<!-- ... -->` comments anywhere in `src/`, `scripts/`, config files, or HTML. This invariant is enforced by `src/__tests__/codeConventions.test.ts`.
3. **Never shuffle option order:** Question options must always render in their original `a`, `b`, `c`, `d` order.
4. **Bilingual UI, Turkish exam content:** UI chrome supports Turkish (`tr`, default) and English (`en`) via `src/i18n/tr.ts` and `src/i18n/en.ts`. Official question stems and options remain in Turkish.
5. **Dark-first theming:** Default theme is `dark`, switchable to `light`. Theme colors live as CSS custom properties in `src/styles/_themes.scss`; layout tokens and mixins live in `_tokens.scss` and `_mixins.scss`.
6. **Sass modules:** Style components and views using co-located `.module.scss` files with modern `@use` syntax.

## Exam Rules (Single Source of Truth: `src/domain/examRules.ts`)

- Question pool: **390 official KEGM questions**
  - `operating`: 151 bank questions -> **20** per exam (40 pts)
  - `technical`: 172 bank questions -> **15** per exam (30 pts)
  - `regulations`: 67 bank questions -> **15** per exam (30 pts)
- Total: **50 questions**, **2 points** per correct answer, **100 max points**.
- Wrong and unanswered questions carry **0 penalty**.
- License thresholds:
  - `>= 75`: Class A (`'A'`)
  - `60..74`: Class B (`'B'`)
  - `< 60`: Not passed (`'none'`)

## Default User Settings (`src/services/storage.ts`)

- `theme`: `'dark'`
- `language`: `'tr'`
- `autoAdvance`: `true`
- `showAnswerAfterSelect`: `true`

## Repository Layout

- `public/pdf/` — Official downloadable KEGM Class A & B question bank PDFs.
- `public/diagrams/` — High-DPI cropped PNG schematics for technical questions and visual options.
- `scripts/extract_questions.py` — PyMuPDF extractor converting `public/pdf/*.pdf` into `src/data/*.json` and `public/diagrams/*.png`.
- `src/data/` — Extracted JSON banks (`operating.json`, `technical.json`, `regulations.json`) and typed loader (`questions.ts`).
- `src/domain/` — Pure exam rules, Fisher-Yates session generator, and grading logic.
- `src/services/` — Versioned, resilient `localStorage` persistence.
- `src/context/` — Central `AppProvider` state management.
- `src/components/` — Reusable UI primitives (`Header`, `QuestionCard`, `ExamNavigator`, `SettingsDialog`, `ImageModal`, `Icons`).
- `src/views/` — Route views (`HomeView`, `QuestionBankView`, `ExamView`, `ExamResultView`, `GuideView`).
- `src/__tests__/` — Automated Vitest suite.

## Verification Commands

Always run both before finishing any change:

```bash
npm run test
npm run build
```

If PDFs in `public/pdf/` change, re-extract and re-test:

```bash
npm run extract
npm run test
```
