# TerraMind MVP Knowledge Loop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a local-first country-learning MVP with individual knowledge-point records, a capital/flag/language quiz, and durable browser persistence.

**Architecture:** Preserve static country data and the lightweight React flow. Put scheduling and quiz construction in pure domain modules, persist per-knowledge-point records through Dexie, and derive country summaries for the home screen from those records.

**Tech Stack:** React, TypeScript, Vite, Tailwind CSS, Dexie/IndexedDB, Vitest, Testing Library.

**Spec:** `docs/data-model.md`

## Global Constraints

- Default palette is `#F7F8F6` with `#168B78` as the principal accent.
- Keep all data in the current browser; do not add accounts or a backend.
- Record flag, capital and language separately for each country.
- Keep the existing project files and user-authored work intact where unrelated.

## Review Focus

- Wrong answers must schedule the exact knowledge point for a one-day retry.
- A correct answer must never overwrite an unrelated knowledge point's history.
- A quiz must offer one correct option and three distinct alternatives.
- Existing localStorage progress must migrate without preventing first render.
- IndexedDB writes must be awaited before the app reports saved progress.

---

### Task 1: Knowledge-point scheduling and quiz construction

**Files:** `src/domain/knowledge.ts`, `src/domain/knowledge.test.ts`, `src/domain/quiz.ts`, `src/domain/quiz.test.ts`

- [ ] Write failing tests for independent scheduling and distinct quiz options.
- [ ] Implement the pure scheduling and quiz APIs.
- [ ] Run the focused domain tests.

### Task 2: Persistent local database

**Files:** `src/domain/database.ts`, `src/domain/database.test.ts`

- [ ] Write failing tests for saving, querying due records, and legacy migration.
- [ ] Implement the Dexie schema and repository helpers.
- [ ] Run the persistence tests.

### Task 3: Learning and testing interface

**Files:** `src/App.tsx`, `src/components/CountryCard.tsx`, `src/components/QuizCard.tsx`, `src/App.test.tsx`, `src/index.css`

- [ ] Write failing behavior tests for the learning-to-quiz-to-feedback flow.
- [ ] Implement the screens and status feedback using the database helpers.
- [ ] Run the full test suite, type check, lint, and production build.
