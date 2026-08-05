/**
 * Last-note-priority monophonic voice stack.
 * Standard soft-synth behavior for keyboard / MIDI → one VCO pitch + ENV gate.
 */
export type MonoVoiceState = {
  held: number[]
}

export const createMonoVoice = (): MonoVoiceState => ({ held: [] })

export type NoteOnResult =
  | { type: 'attack'; midi: number }
  | { type: 'retrigger'; midi: number }
  | { type: 'ignore' }

export type NoteOffResult =
  | { type: 'release' }
  | { type: 'legato'; midi: number }
  | { type: 'ignore' }

export function noteOn(state: MonoVoiceState, midi: number): NoteOnResult {
  const idx = state.held.indexOf(midi)
  if (idx >= 0) state.held.splice(idx, 1)
  const wasEmpty = state.held.length === 0
  state.held.push(midi)
  return wasEmpty ? { type: 'attack', midi } : { type: 'retrigger', midi }
}

export function noteOff(state: MonoVoiceState, midi: number): NoteOffResult {
  const idx = state.held.indexOf(midi)
  if (idx < 0) return { type: 'ignore' }
  state.held.splice(idx, 1)
  if (state.held.length === 0) return { type: 'release' }
  return { type: 'legato', midi: state.held[state.held.length - 1]! }
}

export function allNotesOff(state: MonoVoiceState): void {
  state.held = []
}
