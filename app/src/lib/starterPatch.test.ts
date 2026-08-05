import { describe, expect, it } from 'vitest'
import { createStarterPatch } from '@/lib/starterPatch'

describe('starter patch', () => {
  it('provides osc → filter → vca chain plus env', () => {
    const { nodes, edges } = createStarterPatch()
    expect(nodes.map((n) => n.type).sort()).toEqual(['env', 'vca', 'vcf', 'vco'])
    expect(edges).toHaveLength(2)
    expect(edges.some((e) => e.source === 'vco1' && e.target === 'vcf1')).toBe(true)
    expect(edges.some((e) => e.source === 'vcf1' && e.target === 'vca1')).toBe(true)
  })
})
