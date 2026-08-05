# Feature Plan: scaffold-app

Store at `gf-program/plans/scaffold-app.md`.

**Brief:** `gf-program/briefs/scaffold-app.md` (must be signed).  
**App dir:** from run-state `app_dir`.

Plan steps are declared by contiguous `### Step 1` … `### Step N` headers
(`N` from 1 to 12). Add or remove steps to match the brief — do not invent
product scope.

---

## Preconditions

- [ ] Feature brief signed
- [ ] ADR-0005 consulted
- [ ] Branch: `feature/scaffold-app` (git-flow; started by `resume-after-brief.py`)

---

## Steps

Mark `[ ]` → `[x]` when verification passes. Complete each step with:

```bash
greenfield-loop/.venv/bin/python greenfield-loop/scripts/complete-build-step.py \
  --feature-id scaffold-app --step N --program-dir gf-program
```

### Step 1 — Scaffolding / schema

Verification: `complete-build-step.py --feature-id scaffold-app --step 1` exit 0.

- [x] 1.1 Vite React-TS project under `app/` with pnpm, Tailwind v4, `@` alias, port 5173
- [x] 1.2 package.json scripts: `dev`, `build`, `lint`, `test`, `preview`

### Step 2 — Failing acceptance tests

Inputs: brief acceptance criteria.  
Verification: tests exist and fail for "not implemented"; then
`complete-build-step.py --feature-id scaffold-app --step 2` exit 0.

- [x] 2.1 One Vitest test per acceptance criterion ID (AC1–AC5), initially failing where product shell missing
- [x] 2.2 Test command from ADR-0005 documented in session log (`cd app && pnpm test -- --run`)

### Step 3 — Core tooling

Verification: ADR-0005 unit paths implemented for this step; then
`complete-build-step.py --feature-id scaffold-app --step 3` exit 0.

- [x] 3.1 Vitest + Testing Library configured; oxlint configured for React/TS
- [x] 3.2 shadcn init (Tailwind v4) + add button, card



### Step 4 — UI shell

Verification: smoke tests for primary shell; then
`complete-build-step.py --feature-id scaffold-app --step 4` exit 0.

- [x] 4.1 Synth Flow shell: title + full-viewport canvas placeholder
- [x] 4.2 All AC1–AC5 tests pass; `tsc -b` and lint clean


### Step 5 — Polish / docs

Verification: `complete-build-step.py --feature-id scaffold-app --step 5` exit 0.

- [x] 5.1 `app/README.md` with install/dev/test commands
- [x] 5.2 Lint/format clean; build (`pnpm build`) succeeds


---

## Handoff to verify

When **all** declared steps are `[x]` and each has a matching build session-log
pass, STATUS → `verifying`. Fresh session runs verify (prove → security → judge).
