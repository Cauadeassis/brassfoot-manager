# Copilot instructions

## Project

- This is a Portuguese-language browser football-management game built with Next.js App Router, React, and TypeScript.
- Keep domain and simulation logic in `src/gameEngine/`; keep shared data shapes in `src/types/`; keep cross-page state in `src/stores/`; keep reusable UI in `src/components/`; keep routes and route-specific UI in `src/app/`.
- Preserve strict TypeScript. Use concrete types or existing interfaces; avoid `any` in new code and casts to `unknown as` unless a store/draft boundary already requires an explicit transition.
- Follow existing behavior and naming in the nearest module. User-facing copy is generally Portuguese (`pt-BR`).

## Architecture and state

- Use the Zustand stores for shared UI/game state:
  - `src/stores/useGameStore.ts` owns the persisted career state and composes calendar and market slices.
  - `src/stores/useUIStore.ts` owns modal and interface state.
  - `src/stores/useToastStore.ts` owns toast notifications.
- Put mutable game rules in pure or mostly pure game-engine functions that receive a `GameState`/draft and return or mutate it consistently with existing functions.
- Preserve save compatibility. The persisted store is named `game-save`, and save migrations belong in `normalizeGameState` or its store migration configuration.
- Do not introduce a new persistence or server-state system for routine feature work.
- Keep match simulation separated: event generation, event processing, state creation, and progression have dedicated modules under `src/gameEngine/match/`.
- Import shared types and engine modules using the repository's existing relative-import style unless a file is already using `@/*`.

## React and Next.js conventions

- Mark components that use hooks, Zustand state, browser APIs, or interactive event handlers with `"use client"` when appropriate.
- Use route layouts and pages under `src/app/`; route-specific styles are colocated CSS Modules.
- Reuse components and CSS Module patterns already present in `src/components/` and route folders.
- Preserve responsive behavior and reuse `useIsMobile` or existing UI stores where they are already used.
- Use the existing toast and modal stores for feedback and overlays instead of adding ad hoc global UI state.

## Style

- Format code with Prettier: 2-space indentation, double quotes, LF line endings.
- Keep names and domain terms consistent with the existing code. Add semicolons and trailing commas in multiline structures as Prettier does.
- Avoid formatting or rewriting unrelated files.
- Follow `tsconfig.json`: strict mode and no emitted JavaScript. The `@/*` alias maps to `src/*`.

## Tests and validation

- Tests use Jest 30 with `ts-jest` and live under `src/__tests__/`.
- After a behavior change, add or update the smallest focused Jest test that covers the changed engine/store behavior.
- Reuse existing fixtures and mock patterns in nearby tests. Mock timers and `Math.random` explicitly when testing deterministic match or calendar behavior.
- Run the narrowest relevant test first:
  - `npm test -- --runInBand src/__tests__/match/MatchEngine.test.ts`
  - Replace the path with the directly affected test file.
- Then run the relevant project-wide checks:
  - `npm run typescript`
  - `npm test -- --runInBand`
  - `npm run build` for routing, Next.js, or integration changes
- Do not use the generated `.next/` or `node_modules/` directories as source locations.
- Before finishing, summarize changed files, validation commands, and any known failures.
