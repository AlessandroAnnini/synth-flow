import { describe, expect, it, vi } from 'vitest'
import {
  _parseMidiMessage,
  dispatchParsed,
  parseMidiBytes,
  portMessageKinds,
} from '@/lib/webMidi'

describe('web MIDI message parse', () => {
  it('handles note on / note off', () => {
    const noteOn = vi.fn()
    const noteOff = vi.fn()
    const allNotesOff = vi.fn()
    const h = { noteOn, noteOff, allNotesOff }

    _parseMidiMessage(new Uint8Array([0x90, 60, 100]), h)
    expect(noteOn).toHaveBeenCalledWith(60, expect.closeTo(100 / 127, 5))

    _parseMidiMessage(new Uint8Array([0x80, 60, 0]), h)
    expect(noteOff).toHaveBeenCalledWith(60)
  })

  it('treats note on velocity 0 as note off', () => {
    const noteOn = vi.fn()
    const noteOff = vi.fn()
    _parseMidiMessage(new Uint8Array([0x90, 64, 0]), {
      noteOn,
      noteOff,
      allNotesOff: vi.fn(),
    })
    expect(noteOn).not.toHaveBeenCalled()
    expect(noteOff).toHaveBeenCalledWith(64)
  })

  it('handles CC 123 all notes off', () => {
    const allNotesOff = vi.fn()
    _parseMidiMessage(new Uint8Array([0xb0, 123, 0]), {
      noteOn: vi.fn(),
      noteOff: vi.fn(),
      allNotesOff,
    })
    expect(allNotesOff).toHaveBeenCalled()
  })

  it('parses absolute CC', () => {
    expect(parseMidiBytes(new Uint8Array([0xb0, 74, 64]))).toEqual({
      type: 'cc',
      channel: 0,
      cc: 74,
      value: 64,
    })
  })

  it('dispatches CC with port id', () => {
    const controlChange = vi.fn()
    dispatchParsed(
      parseMidiBytes(new Uint8Array([0xb2, 7, 100])),
      'port-a',
      { notes: false, cc: true },
      {
        noteOn: vi.fn(),
        noteOff: vi.fn(),
        allNotesOff: vi.fn(),
        controlChange,
      },
    )
    expect(controlChange).toHaveBeenCalledWith({
      portId: 'port-a',
      channel: 2,
      cc: 7,
      value: 100,
    })
  })
})

describe('port message kinds', () => {
  it('allows both when roles unset', () => {
    expect(
      portMessageKinds('a', { keyboardPortId: null, controlPortId: null }, 2),
    ).toEqual({ notes: true, cc: true })
  })

  it('splits keyboard vs control ports', () => {
    const roles = { keyboardPortId: 'kb', controlPortId: 'ctrl' }
    expect(portMessageKinds('kb', roles, 2)).toEqual({ notes: true, cc: false })
    expect(portMessageKinds('ctrl', roles, 2)).toEqual({ notes: false, cc: true })
    expect(portMessageKinds('other', roles, 2)).toEqual({ notes: false, cc: false })
  })

  it('allows both when same port is keyboard and control', () => {
    expect(
      portMessageKinds('x', { keyboardPortId: 'x', controlPortId: 'x' }, 1),
    ).toEqual({ notes: true, cc: true })
  })
})
