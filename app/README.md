# Synth Flow (`app/`)

Browser modular subtractive synthesizer: patch VCO / VCF / VCA / ENV on a React Flow canvas and hear Tone.js audio.

## Stack

- React + TypeScript (Vite)
- Tailwind CSS v4 + shadcn/ui (Lucide)
- `@xyflow/react` patch graph
- Zustand persist (`synth-storage`)
- Tone.js audio engine

## Commands

```bash
pnpm install
pnpm dev          # http://localhost:5173
pnpm test
pnpm lint
pnpm build
```

## Usage

1. Drag modules from the left palette onto the canvas (or use the starter patch).
2. Wire outputs (right) to inputs (left).
3. Click **Play** to start the AudioContext and hear the patch.
4. Use **Trigger** on ENV modules for envelope events.

## Layout

- `src/stores/synthStore.ts` — graph state + persist
- `src/lib/audioEngine.ts` — Tone lifecycle
- `src/components/nodes/` — VCO / VCF / VCA / ENV
- `src/components/PatchCanvas.tsx` — React Flow canvas
