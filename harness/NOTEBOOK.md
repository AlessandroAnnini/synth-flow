# Synth Flow — Project Notebook

Context dump for an agentic system that will continue development.
This document describes **what the project is**, **what exists today**, and **what it uses**.
It does not prescribe implementation steps.

---

## One-line purpose

A browser-based modular synthesizer: users patch classic subtractive-synthesis modules on a node graph and hear the result through Web Audio (Tone.js).

---

## Product intent

Synth Flow is a visual patching environment in the spirit of modular hardware (Moog / Buchla-style building blocks), not a fixed “preset keyboard synth.”

Users should be able to:

1. Drag synthesizer modules onto a canvas
2. Wire them together (audio + modulation paths)
3. Tweak parameters on each module (knobs, toggles, faders)
4. Start/stop playback and hear the patch
5. Persist the patch across sessions (localStorage today)

Domain language is subtractive synthesis: oscillators → filters → amplifiers, shaped by envelopes (and eventually LFOs / other modulators).

Learning material originally under `docs/` (filters, envelopes, modular basics, Tone.js, Mafs samples) is copied into `harness/domain/` and distilled below. That material is reference, not product UI.

---

## Current maturity

Early working prototype. Graph UI, drag-and-drop module palette, audio engine bridge, and four playable module types exist. An LFO type is sketched in TypeScript types but not exposed in the UI.

The root `README.md` is still the default Vite template; it does not describe the product.

---

## Tech stack

| Layer | Choice | Version (approx, from package.json) |
|-------|--------|-------------------------------------|
| UI framework | React + TypeScript | React 18.3, TS ~5.6 |
| Bundler / dev | Vite | ^5.4 |
| Node graph | `@xyflow/react` (React Flow) | ^12.3 |
| Audio | Tone.js | ^15.0 |
| App state | Zustand (+ persist, devtools) | ^5.0 |
| Styling | Tailwind CSS + `tailwindcss-animate` | 3.4 |
| UI primitives | Radix UI + shadcn-style components under `src/components/ui/` | various |
| Forms / validation | react-hook-form, zod, @hookform/resolvers | present |
| Math / plots | Mafs | ^0.21 |
| Icons | lucide-react | ^0.460 |
| HTTP | axios | present (not central to synth path) |
| Path alias | `@` → `./src` | via Vite |

Scripts: `dev`, `build` (`tsc -b && vite build`), `lint`, `preview`.
Dev server port: **5173**.

---

## Architecture (conceptual)

Three layers stay in sync:

```
UI graph (React Flow nodes/edges)
        ↕  Zustand store (persisted)
Audio engine (Tone.js nodes + connections)
```

- **Presentation**: React Flow canvas + custom node components + custom edge type (`audioCable`).
- **State**: Zustand store holds `nodes` and `edges`; persists to `localStorage` key `synth-storage`.
- **Audio**: Factory creates Tone nodes; connection manager wires them from edges; engine owns lifecycle (init, play/pause, dispose).

Bridge hook: `useAudioEngine` watches store nodes/edges and pushes updates into the engine after init. Transport UI calls play/toggle and optional test tone.

---

## Module vocabulary

| Type key | Name | Role | UI | Audio (Tone) |
|----------|------|------|----|--------------|
| `vco` | Voltage-Controlled Oscillator | Sound source: waveform, pitch, level, pan, phase, tune | Yes (sidebar) | `Tone.Oscillator` |
| `vcf` | Voltage-Controlled Filter | Spectral shaping: type, cutoff, resonance, mix | Yes | `Tone.Filter` |
| `vca` | Voltage-Controlled Amplifier | Level / mute / voices / glide | Yes | Gain-oriented node |
| `env` | Envelope | DAHDSR-style amplitude/mod shaping; triggerable | Yes | `Tone.Envelope` |
| `lfo` | Low-Frequency Oscillator | Modulation source (modes sketched in types) | **Not in sidebar yet** | Not wired as a first-class module yet |

Waveform types in shared types: `sine`, `square`, `triangle`, `sawtooth`, `desc. ramp`, `asc. ramp`, `noise`, `custom`.

Filter types: `lowpass`, `highpass`, `bandpass`.

Envelope parameters in types: `delay`, `attack`, `hold`, `decay`, `sustain`, `release`.

---

## Connection model

Edges are React Flow connections with handles that encode routing intent.

Connection kinds recognized by the audio layer (from target handle naming):

| Handle cue | Meaning |
|------------|---------|
| (default / main input) | Standard audio routing |
| `-cutoff` | Modulate filter frequency |
| `-resonance` | Modulate filter Q |
| `-amplitude` | Amplitude / envelope-related modulation |
| `-gain` | Gain modulation |

Store validates connections (no self-loops; duplicate exact edges rejected; some parameter inputs single-connection).

Custom edge component: `AudioCableEdge`. Default edge type: `audioCable`.

---

## Source map (important paths)

```
src/
  App.tsx                 # React Flow canvas, DnD drop, node/edge types, sidebar + transport
  main.tsx                # Entry
  types.ts                # SynthNode variants, SynthState, waveforms/filters
  DnDContext.tsx          # Drag type for sidebar → canvas
  stores/store.ts         # Zustand graph state + persistence + connect rules
  hooks/useAudioEngine.ts # Sync store → AudioEngine; play/envelope API for UI
  lib/
    audioEngine.ts        # Engine factory API (init, togglePlay, updateNodes/Connections, dispose)
    audioNodeFactory.ts   # Create/update/dispose Tone nodes per module type
    audioConnectionManager.ts  # Register nodes, apply edge graph to Tone.connect
    utils.ts              # cn() etc.
  components/
    Sidebar.tsx           # Palette: VCO, VCF, VCA, ENV
    Transport.tsx         # Play/stop + test tone
    KnobControl.tsx, FaderControl.tsx
    WaveformDisplay.tsx, WaveformToggle.tsx
    FilterDisplay.tsx, FilterTypeToggle.tsx
    nodes/VCONode.tsx, VCFNode.tsx, VCANode.tsx, ENVNode.tsx
    edges/AudioCableEdge.tsx
    ui/                   # shadcn/Radix primitives
  utils/getId.ts

docs/                     # Original learning notes (mirrored into harness/domain/)

harness/
  NOTEBOOK.md             # This file (project + domain context)
  domain/                 # Copied synthesis / Tone / Mafs reference for agents
```


---

## Key runtime behaviors (facts, not instructions)

- Browsers require a user gesture before audio; the engine uses `Tone.start()` / context resume.
- Play toggles: when “playing,” destination volume is restored and VCOs are started; when “paused,” destination is muted (`-Infinity`) rather than tearing down the graph.
- If play is pressed with no VCO nodes, the engine falls back to a short 440 Hz test tone.
- Empty `data: {}` can appear on newly dropped nodes until UI defaults fill parameters; factory code guards with type checks and defaults.
- Pitch mapping uses MIDI-style numbering with A4 = 69 → 440 Hz, plus `tune` in cents-ish (`tune / 100` semitones).
- Graph state survives reload via Zustand `persist` (nodes + edges only).

---

## UI composition

- Full-page React Flow canvas (`Background`, `Controls`, `fitView`).
- Left/aside sidebar: draggable module chips.
- Bottom-center fixed transport: play/stop, quieter test-tone button.
- Module UIs use Card-based node chrome, knobs, and Mafs-backed waveform/filter displays where present.

---

## Dependencies that define the “feel”

- **React Flow** = patchbay / cable metaphor and graph editing.
- **Tone.js** = instruments, filters, envelopes, transport-adjacent timing, destination.
- **Mafs** = interactive math plots for waveform/filter visualization (docs under `docs/mafs/` show API samples).
- **Zustand persist** = “save your patch” without a backend.
- **Radix + Tailwind** = control surfaces (sliders, toggles, cards), not the audio identity.

There is no backend, auth, or database in this project today.

---

## Out of scope today (implied gaps)

Things that exist only partially or not at all, useful so a future agent knows the frontier:

- LFO module (types only)
- MIDI keyboard / note sequencing
- Preset library / export-import beyond localStorage
- Effects modules (delay, reverb, distortion, etc.)
- Multi-output / mixer bus design beyond VCA
- Collaborative or cloud patches
- Product README / onboarding

---

## Harness domain library (copied from `docs/`)

Full source articles and assets live under `harness/domain/` so this notebook is self-contained for an agent. Originals remain in `docs/`.

| Path | What it is |
|------|------------|
| `harness/domain/learning_synthesis_filters.md` | Perfect Circuit “Learning Synthesis: Filters” (subtractive synthesis, filter types, classic patches, filter FM, pinging, LPG, formants, vintage topologies) |
| `harness/domain/jim_aikins_modular_synthesis_for_beginners_filters_when_less_is_more.md` | Jim Aikin modular beginners: filter glossary (cutoff, resonance, slope/poles, bandpass/notch, modulation) |
| `harness/domain/synthesis_101_envelope_parameters_uses.md` | Phil Mantione Synthesis 101: envelope stages, AHDSR, targets beyond amplitude, LFO vs envelope |
| `harness/domain/tonejs_readme_excerpt.md` | Tone.js upstream overview (start audio, Transport, instruments, effects, signals) |
| `harness/domain/mafs/*.tsx` | Mafs API samples used as reference for waveform/filter plots |
| `harness/domain/assets/` | Local images (filter spectra, ADSR diagram, etc.) |

---

## Domain knowledge (distilled)

Pedagogy that should inform module behavior, labels, and default patches. Detail and nuance are in the full articles above.

### Subtractive synthesis (the project’s sonic model)

- Start with an **oscillator** (constant tone, multiple waveshapes).
- Waveshapes differ by **harmonic content** / overtones: saw and square are rich; triangle weaker; sine is essentially one partial.
- Raw waves are static; musical interest comes from modifying them.
- Primary modifier historically: **VCF** (voltage-controlled filter). Filtering removes or reduces energy in parts of the spectrum → **subtractive synthesis**.
- Classic keyboard voice architecture: one or more oscillators mixed → **filter** → **VCA**, with keyboard pitch driving oscillators, and **envelopes** modulating filter cutoff and VCA gain.
- Filters need harmonic richness to matter; a pure sine through a filter has almost nothing to sculpt.

### Oscillator waveshapes (context for VCO)

Relevant to `WaveformType` in the app:

- Sine: single partial; filter has little to do.
- Saw / square (pulse): harsh, rich harmonics; classic filter fodder.
- Triangle: softer harmonic content.
- Noise: energy at all frequencies (no discrete partials); filterable for wind/percussion-like tones.
- App also names ramp variants and `custom` (map carefully to Tone oscillator types).

### Filters (context for VCF)

**Types the app already models:** lowpass, highpass, bandpass. Notch exists in the literature but is not in app `FilterType` today.

| Term | Meaning |
|------|---------|
| Lowpass | Pass lows; attenuate highs. Core “brightness” control of subtractive synths. |
| Highpass | Pass highs; attenuate lows. |
| Bandpass | Pass a mid band; attenuate above and below. |
| Notch / band-reject | Cut a band; pass the rest (not in app types yet). |
| Cutoff | Frequency where the filter starts acting (≈ −3 dB point in engineering terms). Primary performance control. |
| Resonance / Q / Emphasis | Peak at cutoff; boosts that region. High settings can **self-oscillate** (filter becomes a tone). |
| Slope / poles | How steep attenuation is past cutoff. Common: 6 / 12 / 24 dB/oct. 2-pole ≈ 12 dB/oct; 4-pole ≈ 24 dB/oct. Steeper = more dramatic. |
| Keyboard tracking | Cutoff follows note pitch so brightness stays consistent across the keyboard (common on fixed synths; modular often needs explicit CV mix). |
| Multimode / SVF | One filter module switching or morphing among LP/HP/BP (and sometimes notch). |

**Why filters matter for this product:** much of a synth’s identity is the filter. Cutoff + resonance alone turn one oscillator into many tones. Envelope → cutoff is the classic “pluck / sweep / accent” articulation. LFO → cutoff yields wobble (sine) or hard toggles (square).

**Canonical patches from the docs (mental targets, not requirements):**

1. Oscillator → lowpass filter → output; play with cutoff/resonance.
2. Osc → filter → VCA; ENV → filter cutoff and ENV → VCA (Minimoog / Odyssey style voice).
3. LFO (or random/S&H) → filter cutoff.
4. Audio-rate osc → filter cutoff (**filter FM**).
5. Transient “ping” into a resonant filter → ringing tone.

**Beyond current app scope but in the domain docs:** lowpass gates (Buchla: brightness + loudness together), formant / multi-peak filters, fixed filter banks, comb/allpass, vintage topologies (Moog transistor ladder, diode ladder / TB-303, MS-20 HP+LP series, Steiner-Parker, etc.). Useful if modules expand later.

![Filter type spectra reference](domain/assets/Spectra-1-vert.jpg)

### Envelopes (context for ENV)

An envelope is a triggered control signal over time (usually from a key/gate). It is not only for loudness.

**Classic ADSR:**

| Stage | What it is |
|-------|------------|
| Attack | Time to rise to peak |
| Decay | Time to fall from peak to sustain level |
| Sustain | **Level** (not time) held while the gate is on; can last indefinitely |
| Release | Time to fall to zero after gate off |

**App ENV data is richer (DAHDSR-style):** `delay`, `attack`, `hold`, `decay`, `sustain`, `release`. Hold (AHDSR) is time spent at peak before decay begins. Delay postpones the start of the rise.

Other shapes in literature: AD / AR two-stage; sustain rise/fall; multi-stage with loop points (looped envelopes behave like shaped LFOs).

**Targets:** amplitude (VCA) is the default hardwire on many synths; also filter cutoff, pitch, noise bursts, LFO rate, or any modulatable parameter. Same envelope often hits amplitude and cutoff together.

**Envelope vs LFO:** envelope = usually one-shot, event-triggered, duration tied to gate; LFO = repeating at a rate. Looping envelopes blur that line.

**Trigger modes (domain vocabulary for future note/MIDI work):** poly (per voice), mono (shared until all keys released), retrigger (restart on new key).

![ADSR diagram](domain/assets/Screen-Shot-2017-07-05-at-3.50.34-PM.png)

### Tone.js facts that constrain the audio layer

From the copied Tone overview (`harness/domain/tonejs_readme_excerpt.md`):

- Must call `Tone.start()` from a user gesture before sound works.
- `Tone.now()` / Transport time encodings (`"8n"`, `"4n"`, `"1m"`, …) for scheduling.
- `Tone.getTransport()` is the DAW-like clock (start/stop/loop/BPM).
- Building blocks used or adjacent to this project: Oscillator, Filter, Envelope, Gain, destination; also PolySynth, Player, Sampler, effects if the module set grows.
- Connections can be serial or parallel; signals can modulate parameters (audio-rate control).
- Native Web Audio nodes under the hood; dispose nodes when removing modules.

### Mafs (visualization reference)

`harness/domain/mafs/` holds sample components for coordinates, plots, movable points, interaction. The live app uses Mafs in `WaveformDisplay` / `FilterDisplay` style UI. These files are API/examples, not production modules.

---

## Mental model for future work

Treat the product as: **a modular subtractive synth whose patch is a React Flow graph and whose voice is a Tone.js graph kept in sync with that patch.**

Domain vocabulary from `harness/domain/` (VCO / VCF / VCA / ENV / LFO, cutoff, resonance, ADSR, modulation) is the product language.

Anything new should fit that model: a module type (UI node + data shape + Tone construction + handle semantics), or infrastructure that serves patching/playback/persistence.
)
