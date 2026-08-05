import type { ModuleType } from '@/types'

export type LearnableParam =
  | 'pitch'
  | 'level'
  | 'tune'
  | 'pan'
  | 'cutoff'
  | 'resonance'
  | 'mix'
  | 'gain'
  | 'gainA'
  | 'gainB'
  | 'depth'
  | 'delay'
  | 'hold'
  | 'attack'
  | 'decay'
  | 'sustain'
  | 'release'
  | 'rate'
  | 'min'
  | 'max'

export type MidiBindingTarget = {
  nodeId: string
  param: LearnableParam
}

export type ParamRange = {
  min: number
  max: number
  /** When true, snap scaled value to integer. */
  integer?: boolean
}

/** Ranges mirror ParamRow usage on module nodes. */
export const PARAM_RANGES: Record<LearnableParam, ParamRange> = {
  pitch: { min: 24, max: 96, integer: true },
  level: { min: 0, max: 1 },
  tune: { min: -100, max: 100, integer: true },
  pan: { min: -1, max: 1 },
  cutoff: { min: 20, max: 12000, integer: true },
  resonance: { min: 0.1, max: 20 },
  mix: { min: 0, max: 1 },
  gain: { min: 0, max: 1 },
  gainA: { min: 0, max: 1 },
  gainB: { min: 0, max: 1 },
  depth: { min: -1, max: 1 },
  delay: { min: 0, max: 2 },
  hold: { min: 0, max: 2 },
  attack: { min: 0.001, max: 2 },
  decay: { min: 0.001, max: 2 },
  sustain: { min: 0, max: 1 },
  release: { min: 0.001, max: 3 },
  rate: { min: 0.05, max: 20 },
  min: { min: -2000, max: 8000, integer: true },
  max: { min: -2000, max: 12000, integer: true },
}

export const LEARNABLE_BY_MODULE: Record<ModuleType, LearnableParam[]> = {
  vco: ['pitch', 'level', 'tune', 'pan'],
  vcf: ['cutoff', 'resonance', 'mix'],
  vca: ['gain'],
  env: ['delay', 'attack', 'hold', 'decay', 'sustain', 'release'],
  lfo: ['rate', 'min', 'max'],
  out: ['level'],
  scope: [],
  mix: ['gainA', 'gainB', 'level'],
  noise: ['level'],
  att: ['depth'],
}

export const MIDI_MAP_STORAGE_KEY = 'synth-midi-map'

export function bindingKey(portId: string, channel: number, cc: number): string {
  return `${portId}|${channel}|${cc}`
}

export function parseBindingKey(
  key: string,
): { portId: string; channel: number; cc: number } | null {
  const parts = key.split('|')
  if (parts.length !== 3) return null
  const channel = Number(parts[1])
  const cc = Number(parts[2])
  if (!parts[0] || Number.isNaN(channel) || Number.isNaN(cc)) return null
  return { portId: parts[0], channel, cc }
}

/** Map absolute CC 0–127 onto a param range. */
export function scaleCcToParam(value0to127: number, range: ParamRange): number {
  const t = Math.min(127, Math.max(0, value0to127)) / 127
  const raw = range.min + t * (range.max - range.min)
  if (range.integer) return Math.round(raw)
  return raw
}

/**
 * Insert binding; steals the CC from any prior target (one CC → one param).
 * Also removes any previous binding for the same target.
 */
export function upsertBinding(
  bindings: Record<string, MidiBindingTarget>,
  key: string,
  target: MidiBindingTarget,
): Record<string, MidiBindingTarget> {
  const next: Record<string, MidiBindingTarget> = {}
  for (const [k, v] of Object.entries(bindings)) {
    if (k === key) continue
    if (v.nodeId === target.nodeId && v.param === target.param) continue
    next[k] = v
  }
  next[key] = target
  return next
}

export function findBindingKeyForTarget(
  bindings: Record<string, MidiBindingTarget>,
  target: MidiBindingTarget,
): string | null {
  for (const [k, v] of Object.entries(bindings)) {
    if (v.nodeId === target.nodeId && v.param === target.param) return k
  }
  return null
}
