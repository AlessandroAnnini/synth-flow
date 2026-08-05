# Synth Flow (`app/`)

Browser modular subtractive synthesizer UI. This package is the Vite + React product shell.

## Stack

- React + TypeScript (Vite)
- Tailwind CSS v4 (`@tailwindcss/vite`)
- shadcn/ui (Radix Nova, Lucide icons)
- Vitest + Testing Library

React Flow and Tone.js land in later features.

## Commands

```bash
pnpm install
pnpm dev          # http://localhost:5173
pnpm test         # vitest run
pnpm lint         # oxlint
pnpm build        # tsc -b && vite build
pnpm preview
```

## Layout

- `src/App.tsx` — product shell (title + patch canvas placeholder)
- `src/components/ui/` — shadcn primitives
- `src/acceptance/` — feature acceptance tests

## Patch store

Zustand store at `src/stores/synthStore.ts` persists `nodes` + `edges` to
`localStorage` key `synth-storage`. React Flow canvas: `src/components/PatchCanvas.tsx`.
