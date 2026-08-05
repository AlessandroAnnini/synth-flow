# Agent guide (product harness)

Short, command-first rules for every coding session. Stack commands live in
`gf-program/adr/ADR-0005-technology-stack.md`. Loop schedule lives in
`gf-program/run-state.yaml` — obey `next-action.py`.

Product: **Synth Flow** — browser modular subtractive synth (React Flow + Tone.js).
Brief (read-only): `harness/`. Code: `app/`.

## Hard rules

1. Brief folder (`brief_dir` in run-state) is **read-only**.
2. No application code under `app/` until the feature brief is **signed**.
3. Do not invent schedule order — run `next-action.py` and obey DELEGATE / HANDOFF / STOP.
4. Maker ≠ checker: build may edit `app/`; verify (prove / security / judge) must not.
5. Do not declare done until the harness done-gate for the current phase passes.
6. Audio: user gesture before `Tone.start()`; dispose Tone nodes on delete; sync UI ↔ Zustand ↔ engine.

## Boot

```bash
cd app && pnpm install && pnpm test -- --run && pnpm lint
# Dev server: pnpm dev  (port 5173)
```

After ADR-0005 exports are set in the shell, prefer those UNIT/E2E/SECURITY_* commands for verify.

## Done-gate (by phase)

| Phase | Must exit 0 |
|-------|-------------|
| Build step | `complete-build-step.py --feature-id ID --step N` |
| Prove | `run-adr-tests.py` → `check-app-readonly.py` → `mark-tests-passed.py --passed` |
| Security | `run-security-tools.py` → `check-app-readonly.py` → `check-security-report.py` |
| Judge | `check-app-readonly.py` → `run-judge.py` |

Scratch under `/tmp/gf-*` only. Never soft-pass a failed gate.

## Corrections

Before build or verify, skim `CORRECTIONS.md` for entries mentioning the active
feature. When an agent repeats a mistake, ensure a durable rule is recorded
there (the harness auto-appends on stagnation/reopen; fill the Rule line).
