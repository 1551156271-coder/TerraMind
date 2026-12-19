# TerraMind V0.1 Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish a polished, responsive TerraMind home screen and learning entry while retaining the existing learning and review logic.

**Architecture:** Keep `App.tsx` as the small screen-state container; preserve its `home`, `study`, and `review` states and domain imports. Add Tailwind v4 through Vite, a minimal shadcn-compatible utility and button, and component tests that verify the public navigation affordances.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS v4, shadcn-compatible UI primitives, Vitest, Testing Library, ESLint.

**Spec:** `PLAN.md`

## Global Constraints

- Do not overwrite existing domain logic, country data, storage behavior, or the user's uncommitted README/TASKS changes.
- Scope is foundation setup and entry UI only; do not add quizzes, FSRS, PWA, map, API, or account functionality.
- The UI must remain usable at a 320px viewport and expose visible keyboard focus.

## Review Focus

- Existing study and review buttons must still reach the existing screens after the visual refactor.
- The reset button must remain available; this task must not silently change progress persistence.
- The app must compile under strict TypeScript with the new aliases and Tailwind plugin.
- The home UI must not depend on external data or network requests.
- Narrow viewports must not create a horizontal scrollbar or hide the primary actions.

---

### Task 1: Configure styling and quality tooling

**Files:**
- Modify: `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.app.json`, `src/index.css`
- Create: `components.json`, `src/lib/utils.ts`, `src/components/ui/button.tsx`, `eslint.config.js`

**Interfaces:**
- Produces: Tailwind utility classes in React components; `cn(...inputs)` and `Button` UI primitive available via `@/` imports.

- [ ] Add Tailwind Vite integration, shadcn-compatible dependencies/configuration, the `@/*` TypeScript alias, and ESLint commands.
- [ ] Replace the old global styles with Tailwind imports, tokens, base layout, and keyboard focus defaults.
- [ ] Verify `npm run lint` and `npm run typecheck` execute against the new configuration.

### Task 2: Define and deliver the responsive entry UI

**Files:**
- Create: `src/App.test.tsx`, `src/test/setup.ts`
- Modify: `vite.config.ts`, `src/App.tsx`

**Interfaces:**
- Consumes: `App` default export and the existing `Screen = 'home' | 'study' | 'review'` flow.
- Produces: A semantic home page with named study/review actions that change the visible screen.

- [ ] Write a failing component test asserting that the home page exposes the TerraMind heading plus `开始学习` and `开始复习` buttons, and that `开始学习` opens the country-card flow.
- [ ] Run the targeted test and confirm it fails because the new entry action is absent.
- [ ] Refactor `App.tsx` into a responsive visual shell using the existing state/domain calls unchanged; provide descriptive labels, status cards, and the two named entry actions.
- [ ] Run the targeted test and full test suite; verify the interaction and existing domain tests pass.

### Task 3: Record the V0.1 foundation status

**Files:**
- Create: `PLAN.md`
- Modify: `TASKS.md`, `README.md`

**Interfaces:**
- Produces: A concise top-level plan that links to detailed task tracking and records the foundation work without marking unimplemented roadmap items complete.

- [ ] Create `PLAN.md` with scope, current completion state, commands, and the next reliability tasks.
- [ ] Add an entry to `TASKS.md` for tooling/UI foundation completion and its verification evidence.
- [ ] Update README only where needed to describe the current tooling and commands, preserving user-authored content.
- [ ] Verify tests, linting, type checking, production build, and a short local dev-server health check.
