import type { SynthEdge, SynthNode } from '@/types'

/** Classic osc → filter → VCA voice with ENV present for modulation later. */
export function createStarterPatch(): { nodes: SynthNode[]; edges: SynthEdge[] } {
  const nodes: SynthNode[] = [
    {
      id: 'vco1',
      type: 'vco',
      position: { x: 80, y: 160 },
      data: {
        moduleType: 'vco',
        waveform: 'sawtooth',
        pitch: 48,
        level: 0.7,
        pan: 0,
        tune: 0,
      },
    },
    {
      id: 'vcf1',
      type: 'vcf',
      position: { x: 320, y: 160 },
      data: {
        moduleType: 'vcf',
        filterType: 'lowpass',
        cutoff: 800,
        resonance: 2,
        mix: 1,
      },
    },
    {
      id: 'vca1',
      type: 'vca',
      position: { x: 560, y: 160 },
      data: { moduleType: 'vca', gain: 0.7, muted: false },
    },
    {
      id: 'env1',
      type: 'env',
      position: { x: 320, y: 360 },
      data: {
        moduleType: 'env',
        delay: 0,
        attack: 0.02,
        hold: 0,
        decay: 0.25,
        sustain: 0.4,
        release: 0.35,
      },
    },
  ]

  const edges: SynthEdge[] = [
    { id: 'e-vco-vcf', source: 'vco1', target: 'vcf1', type: 'audioCable' },
    { id: 'e-vcf-vca', source: 'vcf1', target: 'vca1', type: 'audioCable' },
  ]

  return { nodes, edges }
}
