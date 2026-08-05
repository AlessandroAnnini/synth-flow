import { describe, expect, it } from 'vitest'
import { DEFAULT_OCTAVE_BASE, parseKeyboardNote } from '@/lib/computerKeyboard'

const key = (code: string, opts: Partial<KeyboardEvent> = {}) =>
  ({ code, repeat: false, metaKey: false, ctrlKey: false, altKey: false, ...opts }) as KeyboardEvent

describe('computer keyboard map', () => {
  it('maps A to C at octave base', () => {
    expect(parseKeyboardNote(key('KeyA'), DEFAULT_OCTAVE_BASE, 'down')).toEqual({
      type: 'noteOn',
      midi: DEFAULT_OCTAVE_BASE,
    })
  })

  it('maps K to C one octave up', () => {
    expect(parseKeyboardNote(key('KeyK'), DEFAULT_OCTAVE_BASE, 'down')).toEqual({
      type: 'noteOn',
      midi: DEFAULT_OCTAVE_BASE + 12,
    })
  })

  it('ignores key repeat on note on', () => {
    expect(
      parseKeyboardNote(key('KeyA', { repeat: true }), DEFAULT_OCTAVE_BASE, 'down'),
    ).toBeNull()
  })

  it('handles octave shift keys', () => {
    expect(parseKeyboardNote(key('KeyZ'), DEFAULT_OCTAVE_BASE, 'down')).toEqual({
      type: 'octave',
      delta: -1,
    })
    expect(parseKeyboardNote(key('KeyX'), DEFAULT_OCTAVE_BASE, 'down')).toEqual({
      type: 'octave',
      delta: 1,
    })
  })

  it('emits noteOff on keyup', () => {
    expect(parseKeyboardNote(key('KeyA'), DEFAULT_OCTAVE_BASE, 'up')).toEqual({
      type: 'noteOff',
      midi: DEFAULT_OCTAVE_BASE,
    })
  })
})
