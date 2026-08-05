# Feature Brief: graph-store

**Status:** signed  
**Feature id:** graph-store  
**Depends on:** scaffold-app

---

## Problem

The shell has no patch model. Users need a persisted React Flow graph (nodes + edges) with connection rules so later audio and module features can sync against one source of truth.

## User flow

1. Open the app; an empty (or restored) patch graph loads from `localStorage` key `synth-storage`.
2. Add/remove nodes and edges via store actions (UI wiring may be minimal until transport-ui).
3. Reload the page; nodes and edges restore.

```mermaid
flowchart LR
    UI --> Zustand --> localStorage
```

## Acceptance criteria

1. Given the app runs, when the Zustand store initializes, then it exposes `nodes`, `edges`, and actions `onNodesChange`, `onEdgesChange`, `onConnect`, `addNode`, `removeNode` (or equivalent).
2. Given a self-loop connection attempt, when `onConnect` runs, then the edge is rejected.
3. Given a duplicate exact edge, when `onConnect` runs, then the duplicate is rejected.
4. Given nodes/edges in the store, when the page reloads, then the same graph restores from `localStorage` key `synth-storage`.
5. Given unit tests for the store, when `pnpm test` runs, then store validation and persist tests pass.

## Data / API notes

- Persist only `nodes` + `edges` (Zustand `persist`).
- Node `type` strings reserved: `vco` | `vcf` | `vca` | `env`.
- Parameter modulation handles (future): target handle ids may include `-cutoff`, `-resonance`, `-amplitude`, `-gain`.
- `@xyflow/react` may be installed; canvas can remain a thin controlled React Flow wrapper.

## UI or CLI notes

- Minimal: controlled React Flow on the patch-canvas region reading the store (empty graph OK).
- No Tone.js in this feature.

## Open questions

- None.

## Brief sources

- `harness/NOTEBOOK.md` (store, persist key, connection rules)

---

## Sign-off

- [x] I approve this brief. Build may begin. Scope matches the charter.

Signed: _______________  Date: _______________
