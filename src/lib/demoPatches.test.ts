import { describe, expect, it } from 'vitest'
import { DEMO_PATCHES } from '@/lib/demoPatches'

describe('demoPatches', () => {
  it('builds every demo with unique node ids and at least one edge', () => {
    for (const demo of DEMO_PATCHES) {
      const { nodes, edges } = demo.create()
      expect(nodes.length).toBeGreaterThan(1)
      expect(edges.length).toBeGreaterThan(0)
      expect(new Set(nodes.map((n) => n.id)).size).toBe(nodes.length)
    }
  })
})
