# Synth Flow

Browser modular subtractive synthesizer: patch modules on a React Flow canvas and hear Tone.js audio.

## Stack

- React + TypeScript (Vite)
- Tailwind CSS v4 + shadcn/ui (Lucide)
- `@xyflow/react` patch graph
- Zustand persist (`synth-storage`, v2) + MIDI map (`synth-midi-map`)
- Tone.js audio engine

## Commands

```bash
npm install
npm run dev       # http://localhost:5173
npm test
npm run lint
npm run build
```

## Modules

| Module | Role |
|--------|------|
| VCO | Audio source (wave, pitch, level, tune, pan); violet = frequency CV |
| NOISE | Noise source (white / pink / brown, level; type gains matched) |
| MIX | 2-channel mixer (A / B gains + master level); patch into **in A** / **in B** |
| VCF | Filter (type, cutoff, res, mix); amber = cutoff CV; **Curve** = dry/wet/mix response (animates with LFO→cutoff) |
| VCA | Amp / mute; sky = amplitude CV (ENV) |
| ENV | DAHDSR envelope → mod inputs; Delay/Hold/…; Trigger; **Curve** |
| LFO | Control LFO (rate, min/max Hz) → mod inputs |
| ATT | Attenuverter (−1…+1 depth); CV in → CV out (scale/invert LFO/ENV) |
| SCOPE | Passthrough FFT probe; FFT size / Freeze / Log·Lin; resize when selected (axis labels when large) |
| OUT | Master to speakers (required for sound) |

Green cables = audio. Amber cables = modulation.

## Usage

1. Drag modules from the left palette (starter patch loads automatically).
2. Wire **audio** out → audio in, and **CV** out → colored mod ports.
3. **Play** / **P** starts the audio engine.
4. Play notes:
   - **Computer keyboard** (Ableton-style): `A W S E D F T G Y H U J K` · `Z`/`X` octave
   - **USB MIDI keyboard**: **Enable MIDI**, set **Keys** port, play
5. Hold keys for sustain when ENV→VCA amp is patched. **Trig** is a one-shot envelope.
6. The patch **auto-saves** to `localStorage` (`synth-storage`) between sessions. **Export / Import** JSON is a full snapshot: modules (params, positions, sizes), cables, and MIDI Learn maps + port roles (`version: 2`; older `version: 1` files still import).
7. Canvas controls (bottom-left): zoom, fit view, and **Arrange** (dagre left→right tidy of modules).
8. Header theme buttons: System / Light / Dark / Synthwave. Transport **Demos…** loads teaching patches (MIDI keyboard, classic piano, 80s keys, noise hit, two-osc mix).
9. **Clear MIDI** removes all MIDI Learn mappings at once (maps live in `synth-midi-map`).

### Dual MIDI + MIDI Learn (knobs)

You can use **two controllers**: one for notes, one for module knobs (or one device for both).

1. Click **Enable MIDI** (HTTPS / `localhost`; permission prompt; `sysex` off).
2. Choose **Keys** = keyboard port, **Knobs** = control-surface port.
   - One device only: both roles default to that port (notes + CC).
3. On any slider, click the small **cable** icon → **MIDI Learn** (amber pulse).
4. Move a knob on the **Knobs** port → binding saved.
5. Click a mapped icon again to clear that link; **Clear MIDI** clears all mappings; **Esc** cancels learn.
6. Learn icons appear only while MIDI is enabled.
7. Mappings persist in `localStorage` (`synth-midi-map`), separate from the patch.

Absolute CC `0–127` only (no relative encoders in this release).

Mapped CCs update Tone immediately (short ~18ms ramps on continuous params to reduce zipper noise; modulated cutoff/amp and note pitch stay hard-set). Slider UI and patch `localStorage` writes are coalesced (animation frame / ~1s debounce) so multi-knob control stays usable. Graph rewiring runs only when modules or cables change, not on every param tick.

## Layout

- `src/stores/synthStore.ts` — graph state + debounced persist + connection rules
- `src/stores/midiMapStore.ts` — port roles + CC → param bindings
- `src/lib/webMidi.ts` — port-aware notes + CC
- `src/lib/midiCcMap.ts` — scale / learn helpers
- `src/lib/audioEngine.ts` — Tone lifecycle, `setParam`, topology-aware sync
- `src/lib/paramUiCoalesce.ts` — rAF coalesce for MIDI → UI
- `src/lib/filterResponse.ts` — theoretical biquad magnitude (VCF Curve)
- `src/components/viz/FrequencyPlot.tsx` — shared canvas plot
- `src/components/nodes/` — module UIs (Learn on `ParamRow`)
- `src/components/PatchCanvas.tsx` — React Flow canvas
- `src/lib/layoutPatch.ts` — dagre L→R arrange
- `src/components/CanvasControls.tsx` — zoom / fit / arrange
