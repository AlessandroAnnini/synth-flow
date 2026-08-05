import { describe, expect, it } from 'vitest'
import { createStarterPatch } from '@/lib/starterPatch'

describe('starter patch', () => {
  it('provides a full voice into OUT with ENV and LFO mods', () => {
    const { nodes, edges } = createStarterPatch()
    expect(nodes.map((n) => n.type).sort()).toEqual([
      'env',
      'lfo',
      'out',
      'vca',
      'vcf',
      'vco',
    ])
    expect(edges.some((e) => e.source === 'vco1' && e.target === 'vcf1')).toBe(true)
    expect(edges.some((e) => e.source === 'vcf1' && e.target === 'vca1')).toBe(true)
    expect(edges.some((e) => e.source === 'vca1' && e.target === 'out1')).toBe(true)
    expect(
      edges.some(
        (e) =>
          e.source === 'env1' &&
          e.target === 'vca1' &&
          e.targetHandle === 'amplitude',
      ),
    ).toBe(true)
    expect(
      edges.some(
        (e) =>
          e.source === 'env1' &&
          e.target === 'vcf1' &&
          e.targetHandle === 'cutoff',
      ),
    ).toBe(true)
    expect(
      edges.some(
        (e) =>
          e.source === 'lfo1' &&
          e.target === 'vco1' &&
          e.targetHandle === 'frequency',
      ),
    ).toBe(true)
  })
})
