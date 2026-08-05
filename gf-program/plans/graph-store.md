# Feature Plan: graph-store

**Brief:** `gf-program/briefs/graph-store.md`  
**App dir:** `app/`

---

## Preconditions

- [ ] Feature brief signed
- [ ] ADR-0005 consulted
- [ ] Branch: `feature/graph-store`

---

## Steps

### Step 1 — Scaffolding / schema

Verification: `complete-build-step.py --feature-id graph-store --step 1` exit 0.

- [x] 1.1 Install zustand + @xyflow/react; add `src/types.ts` module type unions
- [x] 1.2 Add `src/stores/synthStore.ts` skeleton with nodes/edges state


### Step 2 — Failing acceptance tests

- [ ] 2.1 Store tests for AC1–AC5 (fail until implemented)
- [ ] 2.2 ADR test command documented

### Step 3 — Core store

- [ ] 3.1 Connection validation (no self-loops, no duplicate edges)
- [ ] 3.2 Persist middleware to `synth-storage`

### Step 4 — UI surface

- [ ] 4.1 Controlled React Flow bound to store on patch canvas
- [ ] 4.2 All store tests pass; lint/tsc clean

### Step 5 — Polish

- [ ] 5.1 Update app README with store notes
- [ ] 5.2 `pnpm build` succeeds

---

## Handoff to verify

When all steps `[x]`, STATUS → verifying.
