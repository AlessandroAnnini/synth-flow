import { layoutPatch } from '@/lib/layoutPatch'
import { createStarterPatch } from '@/lib/starterPatch'
import type { SynthEdge, SynthNode } from '@/types'

export type DemoPatch = {
  id: string
  label: string
  description: string
  create: () => { nodes: SynthNode[]; edges: SynthEdge[] }
}

function arranged(
  nodes: SynthNode[],
  edges: SynthEdge[],
): { nodes: SynthNode[]; edges: SynthEdge[] } {
  return { nodes: layoutPatch(nodes, edges), edges }
}

/** Default MIDI keyboard voice (same as first-load starter). */
function midiKeyboard() {
  return createStarterPatch()
}

/** Soft keyed piano-like tone. */
function classicPiano() {
  const nodes: SynthNode[] = [
    {
      id: 'vco1',
      type: 'vco',
      position: { x: 40, y: 120 },
      data: {
        moduleType: 'vco',
        waveform: 'triangle',
        pitch: 60,
        level: 0.8,
        pan: 0,
        tune: 0,
      },
    },
    {
      id: 'vcf1',
      type: 'vcf',
      position: { x: 300, y: 120 },
      data: {
        moduleType: 'vcf',
        filterType: 'lowpass',
        cutoff: 3200,
        resonance: 0.8,
        mix: 1,
        showResponse: true,
      },
    },
    {
      id: 'vca1',
      type: 'vca',
      position: { x: 560, y: 120 },
      data: { moduleType: 'vca', gain: 0.95, muted: false },
    },
    {
      id: 'out1',
      type: 'out',
      position: { x: 800, y: 140 },
      data: { moduleType: 'out', level: 0.75 },
    },
    {
      id: 'env1',
      type: 'env',
      position: { x: 560, y: 340 },
      data: {
        moduleType: 'env',
        delay: 0,
        attack: 0.004,
        hold: 0.02,
        decay: 0.55,
        sustain: 0.15,
        release: 0.45,
        showResponse: true,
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
  ]
  return arranged(nodes, edges)
}

/** Bright '80s polysynth / digital-era keyboard. */
function eightiesKeys() {
  const nodes: SynthNode[] = [
    {
      id: 'vco1',
      type: 'vco',
      position: { x: 40, y: 60 },
      data: {
        moduleType: 'vco',
        waveform: 'sawtooth',
        pitch: 48,
        level: 0.62,
        pan: -0.25,
        tune: -6,
      },
    },
    {
      id: 'vco2',
      type: 'vco',
      position: { x: 40, y: 280 },
      data: {
        moduleType: 'vco',
        waveform: 'square',
        pitch: 48,
        level: 0.55,
        pan: 0.25,
        tune: 8,
      },
    },
    {
      id: 'mix1',
      type: 'mix',
      position: { x: 280, y: 160 },
      data: { moduleType: 'mix', gainA: 0.7, gainB: 0.65, level: 0.85 },
    },
    {
      id: 'vcf1',
      type: 'vcf',
      position: { x: 520, y: 160 },
      data: {
        moduleType: 'vcf',
        filterType: 'lowpass',
        cutoff: 900,
        resonance: 4.5,
        mix: 1,
        showResponse: true,
      },
    },
    {
      id: 'vca1',
      type: 'vca',
      position: { x: 760, y: 160 },
      data: { moduleType: 'vca', gain: 0.88, muted: false },
    },
    {
      id: 'out1',
      type: 'out',
      position: { x: 1000, y: 180 },
      data: { moduleType: 'out', level: 0.78 },
    },
    {
      id: 'env1',
      type: 'env',
      position: { x: 760, y: 380 },
      data: {
        moduleType: 'env',
        delay: 0,
        attack: 0.04,
        hold: 0,
        decay: 0.35,
        sustain: 0.55,
        release: 0.9,
        showResponse: true,
      },
    },
    {
      id: 'lfo1',
      type: 'lfo',
      position: { x: 280, y: 400 },
      data: {
        moduleType: 'lfo',
        waveform: 'sine',
        rate: 0.35,
        // Normalized CV into cutoff scaler (slow sweep)
        min: -0.25,
        max: 0.45,
      },
    },
    {
      id: 'att1',
      type: 'att',
      position: { x: 420, y: 400 },
      data: { moduleType: 'att', depth: 0.55 },
    },
  ]
  const edges: SynthEdge[] = [
    {
      id: 'e-v1-mix',
      source: 'vco1',
      target: 'mix1',
      sourceHandle: 'audio',
      targetHandle: 'inA',
      type: 'audioCable',
    },
    {
      id: 'e-v2-mix',
      source: 'vco2',
      target: 'mix1',
      sourceHandle: 'audio',
      targetHandle: 'inB',
      type: 'audioCable',
    },
    {
      id: 'e-mix-vcf',
      source: 'mix1',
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
      id: 'e-lfo-att',
      source: 'lfo1',
      target: 'att1',
      sourceHandle: 'cv',
      targetHandle: 'cv',
      type: 'audioCable',
    },
    {
      id: 'e-att-vcf',
      source: 'att1',
      target: 'vcf1',
      sourceHandle: 'cv',
      targetHandle: 'cutoff',
      type: 'audioCable',
    },
  ]
  return arranged(nodes, edges)
}

/** Percussive noise hit through filter. */
function noiseHit() {
  const nodes: SynthNode[] = [
    {
      id: 'noise1',
      type: 'noise',
      position: { x: 40, y: 140 },
      data: { moduleType: 'noise', noiseType: 'white', level: 0.55 },
    },
    {
      id: 'vcf1',
      type: 'vcf',
      position: { x: 280, y: 140 },
      data: {
        moduleType: 'vcf',
        filterType: 'lowpass',
        cutoff: 600,
        resonance: 7,
        mix: 1,
        showResponse: true,
      },
    },
    {
      id: 'vca1',
      type: 'vca',
      position: { x: 520, y: 140 },
      data: { moduleType: 'vca', gain: 0.9, muted: false },
    },
    {
      id: 'out1',
      type: 'out',
      position: { x: 760, y: 160 },
      data: { moduleType: 'out', level: 0.75 },
    },
    {
      id: 'env1',
      type: 'env',
      position: { x: 520, y: 360 },
      data: {
        moduleType: 'env',
        delay: 0,
        attack: 0.005,
        hold: 0.02,
        decay: 0.18,
        sustain: 0,
        release: 0.12,
        showResponse: true,
      },
    },
  ]
  const edges: SynthEdge[] = [
    {
      id: 'e-n-vcf',
      source: 'noise1',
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
  ]
  return arranged(nodes, edges)
}

/** Two oscillators blended; LFO depth via ATT into cutoff. */
function twoOscMix() {
  const nodes: SynthNode[] = [
    {
      id: 'vco1',
      type: 'vco',
      position: { x: 40, y: 80 },
      data: {
        moduleType: 'vco',
        waveform: 'sawtooth',
        pitch: 48,
        level: 0.65,
        pan: -0.2,
        tune: 0,
      },
    },
    {
      id: 'vco2',
      type: 'vco',
      position: { x: 40, y: 300 },
      data: {
        moduleType: 'vco',
        waveform: 'square',
        pitch: 55,
        level: 0.55,
        pan: 0.2,
        tune: 7,
      },
    },
    {
      id: 'mix1',
      type: 'mix',
      position: { x: 280, y: 180 },
      data: { moduleType: 'mix', gainA: 0.7, gainB: 0.55, level: 0.85 },
    },
    {
      id: 'vcf1',
      type: 'vcf',
      position: { x: 520, y: 180 },
      data: {
        moduleType: 'vcf',
        filterType: 'lowpass',
        cutoff: 900,
        resonance: 2.5,
        mix: 1,
        showResponse: true,
      },
    },
    {
      id: 'vca1',
      type: 'vca',
      position: { x: 760, y: 180 },
      data: { moduleType: 'vca', gain: 0.85, muted: false },
    },
    {
      id: 'out1',
      type: 'out',
      position: { x: 1000, y: 200 },
      data: { moduleType: 'out', level: 0.8 },
    },
    {
      id: 'lfo1',
      type: 'lfo',
      position: { x: 280, y: 400 },
      data: {
        moduleType: 'lfo',
        waveform: 'sine',
        rate: 0.4,
        min: 0,
        max: 1,
      },
    },
    {
      id: 'att1',
      type: 'att',
      position: { x: 400, y: 400 },
      data: { moduleType: 'att', depth: 0.45 },
    },
    {
      id: 'env1',
      type: 'env',
      position: { x: 760, y: 400 },
      data: {
        moduleType: 'env',
        delay: 0,
        attack: 0.04,
        hold: 0,
        decay: 0.25,
        sustain: 0.5,
        release: 0.45,
        showResponse: false,
      },
    },
  ]

  const edges: SynthEdge[] = [
    {
      id: 'e-v1-mix',
      source: 'vco1',
      target: 'mix1',
      sourceHandle: 'audio',
      targetHandle: 'inA',
      type: 'audioCable',
    },
    {
      id: 'e-v2-mix',
      source: 'vco2',
      target: 'mix1',
      sourceHandle: 'audio',
      targetHandle: 'inB',
      type: 'audioCable',
    },
    {
      id: 'e-mix-vcf',
      source: 'mix1',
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
      id: 'e-lfo-att',
      source: 'lfo1',
      target: 'att1',
      sourceHandle: 'cv',
      targetHandle: 'cv',
      type: 'audioCable',
    },
    {
      id: 'e-att-vcf',
      source: 'att1',
      target: 'vcf1',
      sourceHandle: 'cv',
      targetHandle: 'cutoff',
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
  ]
  return arranged(nodes, edges)
}

export const DEMO_PATCHES: DemoPatch[] = [
  {
    id: 'midi-keys',
    label: 'MIDI keyboard',
    description: 'Playable lead — ENV amp+filter, mild vibrato; knobs stay live',
    create: midiKeyboard,
  },
  {
    id: 'piano',
    label: 'Classic piano',
    description: 'Soft triangle keys with quick hammer and short sustain',
    create: classicPiano,
  },
  {
    id: 'eighties',
    label: "80s keys",
    description: 'Detuned saw/square stack, long release, slow filter LFO',
    create: eightiesKeys,
  },
  {
    id: 'noise-hit',
    label: 'Noise hit',
    description: 'White noise → filter, ENV on amp + cutoff',
    create: noiseHit,
  },
  {
    id: 'two-osc',
    label: 'Two-osc mix',
    description: 'Dual VCO → MIX → VCF; LFO via ATT into cutoff',
    create: twoOscMix,
  },
]
