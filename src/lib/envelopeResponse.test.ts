import { describe, expect, it } from 'vitest'
import {
  envelopeKeypoints,
  formatEnvSeconds,
} from '@/lib/envelopeResponse'

describe('envelopeResponse', () => {
  it('builds a classic ADSR contour peaking at 1 then sustaining', () => {
    const pts = envelopeKeypoints({
      delay: 0,
      attack: 0.1,
      hold: 0,
      decay: 0.2,
      sustain: 0.5,
      release: 0.3,
    })
    expect(pts[0]).toEqual({ t: 0, y: 0 })
    const peak = pts.find((p) => p.y === 1)
    expect(peak).toBeDefined()
    expect(peak!.t).toBeCloseTo(0.1, 5)
    const last = pts[pts.length - 1]!
    expect(last.y).toBe(0)
    expect(last.t).toBeGreaterThan(0.1 + 0.2 + 0.3)
    const atSustain = pts.filter((p) => p.y === 0.5)
    expect(atSustain.length).toBeGreaterThanOrEqual(2)
  })

  it('includes delay and hold plateaus when set', () => {
    const pts = envelopeKeypoints({
      delay: 0.05,
      attack: 0.1,
      hold: 0.08,
      decay: 0.1,
      sustain: 0.6,
      release: 0.2,
    })
    expect(pts.some((p) => p.t === 0.05 && p.y === 0)).toBe(true)
    expect(pts.some((p) => Math.abs(p.t - 0.15) < 1e-9 && p.y === 1)).toBe(
      true,
    )
    expect(pts.some((p) => Math.abs(p.t - 0.23) < 1e-9 && p.y === 1)).toBe(
      true,
    )
  })

  it('formatEnvSeconds covers axis labels', () => {
    expect(formatEnvSeconds(0.005)).toBe('5ms')
    expect(formatEnvSeconds(0.25)).toBe('0.25s')
    expect(formatEnvSeconds(1.5)).toBe('1.5s')
    expect(formatEnvSeconds(12)).toBe('12s')
  })
})
