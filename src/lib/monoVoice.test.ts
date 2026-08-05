import { describe, expect, it } from 'vitest'
import {
  allNotesOff,
  createMonoVoice,
  noteOff,
  noteOn,
} from '@/lib/monoVoice'

describe('mono voice stack', () => {
  it('attacks on first note and releases on last note off', () => {
    const v = createMonoVoice()
    expect(noteOn(v, 60)).toEqual({ type: 'attack', midi: 60 })
    expect(noteOn(v, 64)).toEqual({ type: 'retrigger', midi: 64 })
    expect(noteOff(v, 64)).toEqual({ type: 'legato', midi: 60 })
    expect(noteOff(v, 60)).toEqual({ type: 'release' })
  })

  it('ignores note off for keys not held', () => {
    const v = createMonoVoice()
    expect(noteOff(v, 60)).toEqual({ type: 'ignore' })
  })

  it('allNotesOff clears the stack', () => {
    const v = createMonoVoice()
    noteOn(v, 60)
    allNotesOff(v)
    expect(v.held).toEqual([])
  })
})
