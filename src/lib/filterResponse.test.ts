import { describe, expect, it } from 'vitest'
import {
  blendDryWetDb,
  computeFilterMagnitudeDb,
  formatHz,
  getLogFrequencyAxis,
  isSpectrumSilent,
  RESPONSE_BIN_COUNT,
} from '@/lib/filterResponse'

describe('filterResponse', () => {
  it('exposes a log frequency axis', () => {
    const freqs = getLogFrequencyAxis()
    expect(freqs.length).toBe(RESPONSE_BIN_COUNT)
    expect(freqs[0]).toBeCloseTo(20, 0)
    expect(freqs[RESPONSE_BIN_COUNT - 1]).toBeCloseTo(20000, 0)
    expect(freqs[1]!).toBeGreaterThan(freqs[0]!)
  })

  it('lowpass attenuates highs relative to lows', () => {
    const db = computeFilterMagnitudeDb({
      filterType: 'lowpass',
      cutoff: 500,
      resonance: 1,
    })
    const low = db[8]!
    const high = db[RESPONSE_BIN_COUNT - 8]!
    expect(high).toBeLessThan(low - 6)
  })

  it('highpass attenuates lows relative to highs', () => {
    const db = computeFilterMagnitudeDb({
      filterType: 'highpass',
      cutoff: 2000,
      resonance: 1,
    })
    const low = db[8]!
    const high = db[RESPONSE_BIN_COUNT - 8]!
    expect(low).toBeLessThan(high - 6)
  })

  it('notch dips near cutoff while edges stay closer to unity', () => {
    const cutoff = 1000
    const freqs = getLogFrequencyAxis()
    const db = computeFilterMagnitudeDb({
      filterType: 'notch',
      cutoff,
      resonance: 4,
    })
    let nearIdx = 0
    let nearDist = Infinity
    for (let i = 0; i < freqs.length; i++) {
      const dist = Math.abs(Math.log2(freqs[i]! / cutoff))
      if (dist < nearDist) {
        nearDist = dist
        nearIdx = i
      }
    }
    expect(db[nearIdx]!).toBeLessThan(-12)
    expect(db[8]!).toBeGreaterThan(-3)
    expect(db[RESPONSE_BIN_COUNT - 8]!).toBeGreaterThan(-3)
  })

  it('allpass magnitude stays near flat', () => {
    const db = computeFilterMagnitudeDb({
      filterType: 'allpass',
      cutoff: 800,
      resonance: 2,
    })
    for (const v of db) {
      expect(Math.abs(v)).toBeLessThan(0.5)
    }
  })

  it('formatHz covers scope axis ticks', () => {
    expect(formatHz(0)).toBe('0')
    expect(formatHz(50)).toBe('50')
    expect(formatHz(1000)).toBe('1k')
    expect(formatHz(10000)).toBe('10k')
    expect(formatHz(20000)).toBe('20k')
  })

  it('isSpectrumSilent detects noise floor vs tone', () => {
    const silent = new Float32Array(32).fill(-90)
    expect(isSpectrumSilent(silent)).toBe(true)
    const tone = new Float32Array(32).fill(-90)
    tone[8] = -20
    expect(isSpectrumSilent(tone)).toBe(false)
  })

  it('blendDryWetDb at mix 0 is flat dry; at mix 1 matches wet', () => {
    const wet = computeFilterMagnitudeDb({
      filterType: 'lowpass',
      cutoff: 400,
      resonance: 1,
    })
    const wetCopy = new Float32Array(wet)
    const dryMix = blendDryWetDb(wetCopy, 0)
    expect(Math.abs(dryMix[40]!)).toBeLessThan(0.01)
    const fullWet = blendDryWetDb(wetCopy, 1)
    expect(fullWet[RESPONSE_BIN_COUNT - 8]!).toBeCloseTo(
      wetCopy[RESPONSE_BIN_COUNT - 8]!,
      1,
    )
  })
})
