import type { Edge, Node } from '@xyflow/react'

export type ModuleType =
  | 'vco'
  | 'vcf'
  | 'vca'
  | 'env'
  | 'lfo'
  | 'out'
  | 'scope'
  | 'mix'
  | 'noise'
  | 'att'

export type WaveformType = 'sine' | 'square' | 'triangle' | 'sawtooth'

export type NoiseColor = 'white' | 'pink' | 'brown'

export type FilterType =
  | 'lowpass'
  | 'highpass'
  | 'bandpass'
  | 'notch'
  | 'allpass'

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
  /** When true, show theoretical wet-path frequency response under the knobs. */
  showResponse?: boolean
}

export type ScopeFftSize = 128 | 256 | 512 | 1024

export type ScopeData = {
  moduleType: 'scope'
  fftSize: ScopeFftSize
  freeze: boolean
  freqScale: 'log' | 'lin'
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
  /** When true, show theoretical DAHDSR contour under the knobs. */
  showResponse?: boolean
}

export type LfoData = {
  moduleType: 'lfo'
  waveform: WaveformType
  rate: number
  min: number
  max: number
}

export type OutData = {
  moduleType: 'out'
  level: number
}

export type MixData = {
  moduleType: 'mix'
  /** Channel A level (0–1). */
  gainA: number
  /** Channel B level (0–1). */
  gainB: number
  /** Master output level (0–1). */
  level: number
}

export type NoiseData = {
  moduleType: 'noise'
  noiseType: NoiseColor
  level: number
}

/** Bipolar CV scaler (−1…+1). Negative = invert. */
export type AttData = {
  moduleType: 'att'
  depth: number
}

export type SynthNodeData =
  | VcoData
  | VcfData
  | VcaData
  | EnvData
  | LfoData
  | OutData
  | ScopeData
  | MixData
  | NoiseData
  | AttData

export type SynthNode = Node<SynthNodeData, ModuleType>
export type SynthEdge = Edge

export const STORAGE_KEY = 'synth-storage'
export const STORAGE_VERSION = 2

/** Target handle ids used on the canvas / audio engine. */
export type AudioHandle = 'audio'
export type MixHandle = 'inA' | 'inB'
export type ModHandle = 'cutoff' | 'amplitude' | 'frequency'
export type CvHandle = 'cv'
export type TargetHandle = AudioHandle | MixHandle | ModHandle | CvHandle

export const isModHandle = (h: string | null | undefined): h is ModHandle =>
  h === 'cutoff' || h === 'amplitude' || h === 'frequency'

export const isMixHandle = (h: string | null | undefined): h is MixHandle =>
  h === 'inA' || h === 'inB'

export const isCvHandle = (h: string | null | undefined): h is CvHandle =>
  h === 'cv'

/** Mod handles each processor actually exposes. */
export const MOD_PORTS: Partial<Record<ModuleType, readonly ModHandle[]>> = {
  vcf: ['cutoff'],
  vca: ['amplitude'],
  vco: ['frequency'],
}

export const isControlSource = (type: ModuleType | undefined) =>
  type === 'env' || type === 'lfo' || type === 'att'

/** Modules that reject audio-in cables (sources / CV-only). */
export const rejectsAudioIn = (type: ModuleType | undefined) =>
  type === 'vco' ||
  type === 'env' ||
  type === 'lfo' ||
  type === 'noise' ||
  type === 'att'

/** Relative gains so white/pink/brown feel closer at the same Level. */
export const NOISE_TYPE_GAIN: Record<NoiseColor, number> = {
  white: 0.5,
  pink: 0.82,
  brown: 1,
}
