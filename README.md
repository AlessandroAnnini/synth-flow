# Synth Flow

**v1.0** · Browser modular subtractive synthesizer. Patch modules on a canvas, play with Tone.js audio. Themes include **Synthwave ’84**.

![Synth Flow in Synthwave ’84 - VCO into VCF, Scope, VCA, and Out, with ENV modulating filter and amp](docs/images/synthwave-patch.png)

<p align="center"><em>Patch · modulate · play - no install beyond the browser</em></p>

---

## Features

- **Node-based patching** - VCO, Noise, Mix, VCF, VCA, ENV, LFO, Att, Scope, Out on a React Flow canvas
- **Live audio** - Tone.js engine; **Play** / `P` to start, **Trig** for one-shot envelopes
- **Modulation** - green audio cables, amber CV; ENV / LFO / Att into cutoff, amp, pitch
- **Computer keyboard** - Ableton-style keys (`A W S E D F T G Y H U J K`, `Z`/`X` octave)
- **USB MIDI** - notes + dual-port roles (**Keys** / **Knobs**) with **MIDI Learn** on every slider
- **Visual feedback** - filter response curves, ENV shapes, FFT Scope
- **Themes** - System · Light · Dark · **Synthwave ’84**
- **Demos** - MIDI keyboard, classic piano, 80s keys, noise hit, two-osc mix
- **Arrange & fit** - dagre left→right tidy, zoom, fit view
- **Persistence** - auto-save to `localStorage`; Export / Import full patch JSON (v2, incl. MIDI maps)

---

## Quick start

```bash
npm install
npm run dev       # http://localhost:5173
npm test
npm run lint
npm run build
```

1. Drag modules from the left palette (a starter patch loads on first visit).
2. Wire **audio** out → in, and **CV** out → colored mod ports.
3. Hit **Play**, then play notes on the computer keyboard or a MIDI controller.
4. Hold keys for sustain when ENV → VCA amp is patched.

---

## Modules

| Module    | Role                                                              |
| --------- | ----------------------------------------------------------------- |
| **VCO**   | Oscillator (wave, pitch, level, tune, pan); violet = frequency CV |
| **NOISE** | White / pink / brown noise                                        |
| **MIX**   | 2-channel mixer → **in A** / **in B**                             |
| **VCF**   | Filter + optional response curve; amber = cutoff CV               |
| **VCA**   | Amp / mute; sky = amplitude CV                                    |
| **ENV**   | DAHDSR → mod inputs; Trigger; curve                               |
| **LFO**   | Rate + min/max → mod inputs                                       |
| **ATT**   | Attenuverter (−1…+1) - scale / invert CV                          |
| **SCOPE** | Passthrough FFT probe                                             |
| **OUT**   | Master to speakers _(required for sound)_                         |

**Green** cables = audio · **Amber** cables = modulation.

---

## MIDI Learn

1. **Enable MIDI** (HTTPS / `localhost`).
2. Choose **Keys** (notes) and **Knobs** (CC) - or one device for both.
3. On a slider, click the cable icon → **MIDI Learn** → move a knob.
4. Click again to clear one mapping; **Clear MIDI** clears all; **Esc** cancels.

Absolute CC `0–127` only. CC updates Tone immediately (~18 ms ramps on continuous params); UI + persist are coalesced for smooth multi-knob control.

---

## Stack

| Layer | Tech                                                   |
| ----- | ------------------------------------------------------ |
| UI    | React 19 · TypeScript · Vite · Tailwind v4 · shadcn/ui |
| Graph | `@xyflow/react`                                        |
| Audio | Tone.js                                                |
| State | Zustand (`synth-storage` v2, `synth-midi-map`)         |

---

## Project layout

| Path                                  | Responsibility                            |
| ------------------------------------- | ----------------------------------------- |
| `src/stores/synthStore.ts`            | Graph + persist + connection rules        |
| `src/stores/midiMapStore.ts`          | Port roles + CC → param                   |
| `src/lib/audioEngine.ts`              | Tone lifecycle, `setParam`, topology sync |
| `src/lib/webMidi.ts` / `midiCcMap.ts` | MIDI I/O + learn helpers                  |
| `src/lib/layoutPatch.ts`              | Dagre arrange                             |
| `src/components/PatchCanvas.tsx`      | React Flow canvas                         |
| `src/components/nodes/`               | Module UIs                                |

---

## License

[PolyForm Noncommercial 1.0.0](LICENSE) - © 2026 [Alessandro Filippo Annini](https://alessandroannini.com).

Personal, educational, and other **noncommercial** use is allowed. **Commercial use is not permitted** without a separate license from the author.
