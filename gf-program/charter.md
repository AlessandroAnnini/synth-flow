# Project Charter

**Status:** signed  
**Last updated:** 2026-08-05

---

## Problem

People who want to learn or sketch subtractive synthesis need a place to patch modules visually and hear the result immediately. Hardware modular is expensive and physical. Fixed "preset keyboard" softsynths hide the signal path. A browser-based modular patcher (VCO → VCF → VCA shaped by envelopes) closes that gap: drag modules, wire cables, tweak knobs, hear the patch, keep it across reloads.

## Users

- Primary: musicians, sound designers, and synthesis learners who want a Moog/Buchla-style patching sandbox in the browser
- Secondary: educators and agents continuing development from `harness/` domain notes

## Goals

1. Ship a playable modular subtractive synth: drag modules onto a React Flow canvas, wire audio/modulation paths, hear Tone.js output after a user gesture.
2. Support the core module set from the brief: VCO, VCF, VCA, ENV (with LFO as a follow-on once types and wiring are defined).
3. Persist patches in `localStorage` (no backend). Keep UI graph, Zustand store, and Tone graph in sync.
4. Match domain vocabulary (cutoff, resonance, DAHDSR, waveforms) so labels and defaults teach subtractive synthesis, not just "make noise."

## Non-goals

- Backend, auth, cloud collaboration, or multi-user patches
- Full DAW (arrangement, stems, sample library, plugin host)
- MIDI keyboard / note sequencing in the first backlog (types may leave room; not MVP)
- Effects suite (delay, reverb, distortion) in MVP
- Marketing landing page as the product (this is an app surface; see design note below)
- Recreating vintage filter topologies (Moog ladder, Steiner-Parker, etc.) as separate modules

## Constraints

- Tech stack: see `ADR-0005-technology-stack.md` under the program `adr/` folder
- Client-only SPA; must honor browser autoplay policy (`Tone.start()` / context resume from a user gesture)
- Brief folder `harness/` is read-only intake; product code lives under `app/`
- Greenfield loop: no app code until feature briefs are signed
- Design taste skill applies lightly: this is dense product UI (patchbay), not a marketing landing. Use shadcn/Radix for controls; avoid landing-page hero patterns on the editor itself
- Icons: project brief historically used lucide; prefer Phosphor/HugeIcons/Tabler for new work unless charter sign-off keeps lucide for consistency with prior prototype notes

## Success metrics

| Metric | Target |
|--------|--------|
| Classic voice patch | User can build osc → lowpass → VCA with ENV → cutoff and ENV → amp and hear a gated note |
| Graph fidelity | Adding/removing nodes or cables updates Tone connections without leaks or orphan nodes |
| Persistence | Reload restores last patch (nodes + edges) from `localStorage` |
| Autoplay compliance | No audio until explicit transport/start gesture; clear muted/ready state in UI |
| Verify gate | Unit tests + security tools + binary judge pass per feature |

## Brief sources

Paths under the intake folder this charter was derived from:

- `harness/NOTEBOOK.md` (product intent, stack, architecture, module vocabulary, connection model, source map, out-of-scope)
- `harness/domain/learning_synthesis_filters.md`
- `harness/domain/jim_aikins_modular_synthesis_for_beginners_filters_when_less_is_more.md`
- `harness/domain/synthesis_101_envelope_parameters_uses.md`
- `harness/domain/tonejs_readme_excerpt.md`
- `harness/domain/mafs/*.tsx` (visualization API reference)
- `harness/domain/assets/` (filter spectra, ADSR diagram)

External best-practice sources consulted during intake (not in brief folder):

- [React Flow + Web Audio tutorial](https://reactflow.dev/learn/tutorials/react-flow-and-the-web-audio-api) and [xyflow/react-flow-web-audio](https://github.com/xyflow/react-flow-web-audio)
- [Tone.js + React wiki](https://github.com/Tonejs/Tone.js/wiki/Using-Tone.js-with-React-React-Typescript-or-Vue)
- [MDN Web Audio best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)
- Tone.js skill (`.agents/skills/tonejs`), React Flow skill (`.agents/skills/react-flow`), design-taste skill (product-UI caveat)

## Architecture principles (from brief + research)

Keep three layers in sync:

```
UI graph (React Flow nodes/edges)
        ↕  Zustand store (persisted)
Audio engine (Tone.js nodes + connections)
```

Hard rules from research to encode in build:

1. **Single audio context**; start/resume only from a user gesture.
2. **Hold Tone nodes in refs / engine maps**, never recreate on every React render; always `dispose()` on node delete.
3. **Stable `nodeTypes` / `edgeTypes`** (define outside render); import `@xyflow/react/dist/style.css`.
4. **Parameter changes** prefer `rampTo` / AudioParam scheduling over hard `.value` jumps for cutoff/gain.
5. **Connection validation** in the store (no self-loops; parameter inputs single-connection where noted).
6. **Mute via destination volume** (or equivalent) for pause without tearing down the graph (per notebook runtime facts).

## Open questions

Load-bearing questions the loop must not invent past. Copy each into
`gf-program/decisions.yaml` with `status: open` and `blocks: [charter_signoff]`
(or `design` / `build`) until answered or deferred.

- **dq-001**: Scaffold greenfield under `app/` (Vite + React + TS as notebook describes), or is there an existing prototype elsewhere to import? Workspace today has only `harness/` + `greenfield-loop/` (no `src/`).
- **dq-002**: MVP module set: ship VCO/VCF/VCA/ENV only, or include LFO in the first playable slice?
- **dq-003**: Envelope trigger model for MVP without MIDI: transport-gated auto-trigger, manual trigger button on ENV, or both?
- **dq-004**: Icon library: keep lucide (notebook) or switch to Phosphor/Tabler per design-taste skill?
- **dq-005**: Tailwind major version: notebook cites Tailwind 3.4; design-taste defaults to v4. Which for `app/`?

---

## Sign-off

- [x] I approve this charter and the backlog in `backlog.yaml` as the scope for the greenfield loop.

Signed: _______________  Date: _______________
