/**
 * Ableton-style computer-keyboard → MIDI map (one octave on home row).
 * A=W…J white/black keys; Z/X octave down/up.
 * Avoids KeyP (transport). Trig is toolbar-only so T can be F#.
 */
const NOTE_CODES: Record<string, number> = {
  KeyA: 0, // C
  KeyW: 1, // C#
  KeyS: 2, // D
  KeyE: 3, // D#
  KeyD: 4, // E
  KeyF: 5, // F
  KeyT: 6, // F#
  KeyG: 7, // G
  KeyY: 8, // G#
  KeyH: 9, // A
  KeyU: 10, // A#
  KeyJ: 11, // B
  KeyK: 12, // C + 1 oct
}

export type KeyboardNoteEvent =
  | { type: 'noteOn'; midi: number }
  | { type: 'noteOff'; midi: number }
  | { type: 'octave'; delta: number }
  | null

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'SELECT' ||
    tag === 'TEXTAREA' ||
    target.isContentEditable
  )
}

export function parseKeyboardNote(
  e: KeyboardEvent,
  octaveBase: number,
  phase: 'down' | 'up',
): KeyboardNoteEvent {
  if (e.metaKey || e.ctrlKey || e.altKey) return null
  if (e.code === 'KeyZ' && phase === 'down' && !e.repeat) {
    return { type: 'octave', delta: -1 }
  }
  if (e.code === 'KeyX' && phase === 'down' && !e.repeat) {
    return { type: 'octave', delta: 1 }
  }
  const offset = NOTE_CODES[e.code]
  if (offset === undefined) return null
  if (phase === 'down' && e.repeat) return null
  const midi = octaveBase + offset
  if (midi < 0 || midi > 127) return null
  return phase === 'down'
    ? { type: 'noteOn', midi }
    : { type: 'noteOff', midi }
}

export const DEFAULT_OCTAVE_BASE = 48 // C3
