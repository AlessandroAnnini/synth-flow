import { layoutPatch } from '@/lib/layoutPatch'
import type { SynthEdge, SynthNode } from '@/types'

/**
 * MIDI / computer-keyboard voice:
 * VCO → VCF → VCA → OUT · ENV→amp + filter · mild LFO vibrato.
 * Cutoff / res / ENV knobs stay audible under CV (additive + scaled cutoff mod).
 */
export function createStarterPatch(): { nodes: SynthNode[]; edges: SynthEdge[] } {
  const nodes: SynthNode[] = [
    {
      id: 'vco1',
      type: 'vco',
      position: { x: 40, y: 120 },
      data: {
        moduleType: 'vco',
        waveform: 'sawtooth',
        pitch: 48,
        level: 0.75,
        pan: 0,
        tune: 0,
      },
    },
    {
      id: 'vcf1',
      type: 'vcf',
      position: { x: 320, y: 120 },
      data: {
        moduleType: 'vcf',
        filterType: 'lowpass',
        cutoff: 1100,
        resonance: 2.2,
        mix: 1,
        showResponse: true,
      },
    },
    {
      id: 'vca1',
      type: 'vca',
      position: { x: 600, y: 120 },
      data: { moduleType: 'vca', gain: 0.9, muted: false },
    },
    {
      id: 'out1',
      type: 'out',
      position: { x: 860, y: 140 },
      data: { moduleType: 'out', level: 0.8 },
    },
    {
      id: 'env1',
      type: 'env',
      position: { x: 600, y: 360 },
      data: {
        moduleType: 'env',
        delay: 0,
        attack: 0.012,
        hold: 0,
        decay: 0.28,
        sustain: 0.62,
        release: 0.4,
        showResponse: true,
      },
    },
    {
      id: 'lfo1',
      type: 'lfo',
      position: { x: 40, y: 360 },
      data: {
        moduleType: 'lfo',
        waveform: 'sine',
        rate: 5.5,
        // Hz offset summed onto oscillator pitch (vibrato)
        min: -9,
        max: 9,
      },
    },
  ]

  const edges: SynthEdge[] = [
    {
      id: 'e-vco-vcf',
      source: 'vco1',
      target: 'vcf1',
      sourceHandle: 'audio',
      targetHandle: 'audio',
      type: 'audioCable',
    },
    {
      id: 'e-vcf-vca',
      source: 'vcf1',
      target: 'vca1',
      sourceHandle: 'audio',
      targetHandle: 'audio',
      type: 'audioCable',
    },
    {
      id: 'e-vca-out',
      source: 'vca1',
      target: 'out1',
      sourceHandle: 'audio',
      targetHandle: 'audio',
      type: 'audioCable',
    },
    {
      id: 'e-env-vca',
      source: 'env1',
      target: 'vca1',
      sourceHandle: 'cv',
      targetHandle: 'amplitude',
      type: 'audioCable',
    },
    {
      id: 'e-env-vcf',
      source: 'env1',
      target: 'vcf1',
      sourceHandle: 'cv',
      targetHandle: 'cutoff',
      type: 'audioCable',
    },
    {
      id: 'e-lfo-vco',
      source: 'lfo1',
      target: 'vco1',
      sourceHandle: 'cv',
      targetHandle: 'frequency',
      type: 'audioCable',
    },
  ]

  return { nodes: layoutPatch(nodes, edges), edges }
}
