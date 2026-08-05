# Feature Brief: scaffold-app

**Status:** signed  
**Feature id:** scaffold-app  
**Depends on:** none

---

## Problem

There is no product codebase yet. Build and verify need a Vite + React + TypeScript app under `app/` with Tailwind v4, shadcn/ui, path aliases, lint/test scripts, and a minimal shell so later features can add React Flow and Tone.js without re-scaffolding.

## User flow

1. Developer clones the repo and runs `cd app && pnpm install`.
2. `pnpm test -- --run`, `pnpm lint`, and `pnpm exec tsc -b` succeed.
3. `pnpm dev` serves a branded Synth Flow shell on port 5173 (placeholder canvas area, no audio yet).

```mermaid
flowchart LR
    Install --> Test --> DevServer --> ShellUI
```

## Acceptance criteria

Numbered, testable. Build step 2 maps one test per ID.

1. Given a clean checkout, when `cd app && pnpm install && pnpm test -- --run` runs, then Vitest exits 0 and at least one test asserts the app root renders "Synth Flow".
2. Given the app is installed, when `pnpm exec tsc -b --pretty false` runs, then TypeScript compiles with exit 0.
3. Given the app is installed, when `pnpm lint` runs, then the project linter (oxlint) exits 0.
4. Given `components.json` exists, when inspecting the project, then shadcn is initialized (Tailwind v4) and at least `button` and `card` components exist under `src/components/ui/`.
5. Given `pnpm dev` is started, when opening the app, then the page shows the product title Synth Flow and a full-viewport shell region reserved for the future patch canvas (no Tone audio init required in this feature).

## Data / API notes

- No backend. No localStorage patch schema yet (owned by `graph-store`).
- Path alias `@` → `./src` via Vite + tsconfig.
- ADR-0005 commands must work from repo root via `cd app && …`.

## UI or CLI notes

- Dark, rack-adjacent shell (zinc neutrals, single muted accent). Product UI, not a marketing hero.
- Icons: `lucide-react`.
- Do not add React Flow or Tone.js graph wiring in this feature (deps may be listed as optional/future; prefer adding them in later features unless scaffold needs them for empty imports). Keep scaffold lean: React + Vite + Tailwind v4 + shadcn + vitest + eslint only.

## Open questions

- None blocking. dq-001..dq-005 answered at program level.

## Brief sources

Evidence paths under the intake folder:

- `harness/NOTEBOOK.md` (stack table, port 5173, `@` alias, shadcn under components/ui)
- `gf-program/adr/ADR-0005-technology-stack.md`
- `gf-program/decisions.yaml` (dq-001, dq-004, dq-005)

---

## Sign-off

- [x] I approve this brief. Build may begin. Scope matches the charter.

Signed: _______________  Date: _______________
