# ADR-0005: Technology Stack

**Status:** accepted  
**Date:** 2026-08-05

## Context

Agents need a single declared stack so build/verify/security do not invent frameworks or scanners. Stack is grounded in `harness/NOTEBOOK.md` plus current Vite/shadcn practice. Decisions dq-001..dq-005 answered 2026-08-05.

## Decision

| Layer | Choice | Command |
|-------|--------|---------|
| Language | TypeScript + React (Vite template) | |
| Package manager | pnpm (fallback npm) | `pnpm install` |
| App layout | `app/` (Vite SPA) | `cd app && pnpm dev` (port 5173) |
| Node graph | `@xyflow/react` | |
| Audio | `tone` (^15) | |
| State | Zustand (+ persist, optional devtools) | |
| Styling | Tailwind CSS **v4** (`@tailwindcss/vite`) + shadcn/ui | |
| Icons | `lucide-react` (shadcn default; dq-004) | |
| Math plots | `mafs` (waveform/filter displays) | |
| Unit / API tests | Vitest | `$UNIT_TEST_CMD` |
| E2E / acceptance | Playwright (smoke) or Vitest until E2E lands | `$E2E_TEST_CMD` |
| Secrets scan | gitleaks if installed, else no-op | `$SECURITY_SECRETS_CMD` |
| SCA (dependencies) | `pnpm audit` / npm audit | `$SECURITY_SCA_CMD` |
| SAST | `pnpm exec tsc -b --pretty false` | `$SECURITY_SAST_CMD` |
| Lint / format | oxlint (Vite template default) | `cd app && pnpm lint` |

```bash
export UNIT_TEST_CMD='bash -lc "cd app && pnpm test -- --run"'
export E2E_TEST_CMD='bash -lc "cd app && pnpm test -- --run"'
export SECURITY_SECRETS_CMD='bash -lc "command -v gitleaks >/dev/null && gitleaks detect --source app --no-git || true"'
export SECURITY_SCA_CMD='bash -lc "cd app && (pnpm audit --prod || npm audit --omit=dev || true)"'
export SECURITY_SAST_CMD='bash -lc "cd app && pnpm exec tsc -b --pretty false"'
```

- `run-adr-tests.py` parses UNIT/E2E exports → fingerprint-bound `verify/<id>.harness.json`
- `run-security-tools.py` parses SECURITY_* exports → fingerprint-bound `security/<id>.tools.json`

All three SECURITY_* exports are required. Use a documented no-op (`true`) only when a category has no tool yet; still fill the security report sections.

## Architecture constraints (non-negotiable)

1. Call `Tone.start()` (or resume context) from a user gesture before sound.
2. Tone nodes live in an engine layer (refs/maps); dispose on graph delete; never allocate per-render.
3. React Flow: import official CSS; keep `nodeTypes`/`edgeTypes` stable; use `ReactFlowProvider` when calling `useReactFlow` outside the canvas.
4. Parameter automation: prefer `rampTo` / scheduled AudioParam methods for continuous controls.
5. Persist graph state only (nodes + edges) via Zustand persist; no secrets in storage.

## Consequences

- `run-adr-tests.py`, `run-security-tools.py`, and `run-judge.py` / `check-security-report.py` expect these commands here.
- Changing stack mid-program requires updating this ADR and re-signing affected briefs if acceptance criteria change.
- Until `app/` exists, UNIT/E2E commands will fail; first feature `scaffold-app` must make them green.
