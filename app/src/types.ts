import type { Edge, Node } from '@xyflow/react'

export type ModuleType = 'vco' | 'vcf' | 'vca' | 'env'

export type WaveformType =
  | 'sine'
  | 'square'
  | 'triangle'
  | 'sawtooth'
  | 'noise'

export type FilterType = 'lowpass' | 'highpass' | 'bandpass'

export type VcoData = {
  moduleType: 'vco'
  waveform: WaveformType
  pitch: number
  level: number
  pan: number
  tune: number
}

export type VcfData = {
  moduleType: 'vcf'
  filterType: FilterType
  cutoff: number
  resonance: number
  mix: number
}

export type VcaData = {
  moduleType: 'vca'
  gain: number
  muted: boolean
}

export type EnvData = {
  moduleType: 'env'
  delay: number
  attack: number
  hold: number
  decay: number
  sustain: number
  release: number
}

export type SynthNodeData = VcoData | VcfData | VcaData | EnvData

export type SynthNode = Node<SynthNodeData, ModuleType>
export type SynthEdge = Edge

export const STORAGE_KEY = 'synth-storage'
