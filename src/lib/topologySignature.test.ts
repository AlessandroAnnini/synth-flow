import { describe, expect, it } from 'vitest'
import { topologySignature } from '@/lib/topologySignature'
import type { SynthEdge, SynthNode } from '@/types'

const node = (id: string): SynthNode =>
  ({
    id,
    type: 'vco',
    position: { x: 0, y: 0 },
    data: { moduleType: 'vco', pitch: 60 },
  }) as SynthNode

describe('topologySignature', () => {
  it('ignores param value and position changes', () => {
    const a = node('n1')
    const b = { ...node('n1'), position: { x: 99, y: 99 }, data: { ...a.data, pitch: 80 } }
    const edges: SynthEdge[] = []
    expect(topologySignature([a], edges)).toBe(topologySignature([b as SynthNode], edges))
  })

  it('changes when edges or node ids change', () => {
    const n1 = node('a')
    const n2 = node('b')
    const edges: SynthEdge[] = [
      { id: 'e1', source: 'a', target: 'b', type: 'audioCable' },
    ]
    const base = topologySignature([n1, n2], edges)
    expect(topologySignature([n1, n2], [])).not.toBe(base)
    expect(topologySignature([n1], edges)).not.toBe(base)
  })

  it('changes when module type changes for the same id', () => {
    const vco = node('n1')
    const lfo = {
      ...node('n1'),
      type: 'lfo' as const,
      data: {
        moduleType: 'lfo' as const,
        waveform: 'sine' as const,
        rate: 1,
        min: 200,
        max: 2000,
      },
    }
    expect(topologySignature([vco], [])).not.toBe(
      topologySignature([lfo as SynthNode], []),
    )
  })
})
