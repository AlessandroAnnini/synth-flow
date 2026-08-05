import { describe, expect, it } from 'vitest'
import {
  bindingKey,
  scaleCcToParam,
  upsertBinding,
} from '@/lib/midiCcMap'

describe('midiCcMap', () => {
  it('scales CC 0–127 across a range', () => {
    expect(scaleCcToParam(0, { min: 20, max: 12000, integer: true })).toBe(20)
    expect(scaleCcToParam(127, { min: 20, max: 12000, integer: true })).toBe(12000)
    expect(scaleCcToParam(64, { min: 0, max: 1 })).toBeCloseTo(64 / 127, 5)
  })

  it('builds binding keys', () => {
    expect(bindingKey('p1', 0, 74)).toBe('p1|0|74')
  })

  it('steals CC from prior param and drops duplicate target', () => {
    const first = upsertBinding({}, 'p|0|1', { nodeId: 'vca1', param: 'gain' })
    const stolen = upsertBinding(first, 'p|0|1', {
      nodeId: 'vcf1',
      param: 'cutoff',
    })
    expect(stolen['p|0|1']).toEqual({ nodeId: 'vcf1', param: 'cutoff' })

    const rebound = upsertBinding(stolen, 'p|0|2', {
      nodeId: 'vcf1',
      param: 'cutoff',
    })
    expect(rebound['p|0|1']).toBeUndefined()
    expect(rebound['p|0|2']).toEqual({ nodeId: 'vcf1', param: 'cutoff' })
  })
})
