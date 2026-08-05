import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isValidConnection, useSynthStore } from '@/stores/synthStore'
import type { SynthNode } from '@/types'

const node = (id: string, type: SynthNode['type']): SynthNode =>
  ({
    id,
    type,
    position: { x: 0, y: 0 },
    data: { moduleType: type },
  }) as SynthNode

describe('graph-store acceptance', () => {
  beforeEach(() => {
    localStorage.clear()
    useSynthStore.setState({ nodes: [], edges: [] })
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('AC1: store exposes nodes, edges, and graph actions', () => {
    const s = useSynthStore.getState()
    expect(s.nodes).toEqual([])
    expect(s.edges).toEqual([])
    expect(typeof s.onNodesChange).toBe('function')
    expect(typeof s.onEdgesChange).toBe('function')
    expect(typeof s.onConnect).toBe('function')
    expect(typeof s.addNode).toBe('function')
    expect(typeof s.removeNode).toBe('function')
  })

  it('AC2: rejects self-loop connections', () => {
    expect(
      isValidConnection(
        { source: 'a', target: 'a', sourceHandle: null, targetHandle: null },
        [node('a', 'vco')],
        [],
      ),
    ).toBe(false)
  })

  it('AC3: rejects duplicate exact edges', () => {
    const nodes = [node('a', 'vco'), node('b', 'vcf')]
    const edges = [
      {
        id: 'e1',
        source: 'a',
        target: 'b',
        sourceHandle: null,
        targetHandle: null,
      },
    ]
    expect(
      isValidConnection(
        { source: 'a', target: 'b', sourceHandle: null, targetHandle: null },
        nodes,
        edges,
      ),
    ).toBe(false)
  })

  it('AC4: persists nodes and edges to synth-storage (debounced)', () => {
    const id = useSynthStore.getState().addNode('vco', { x: 10, y: 20 })
    const id2 = useSynthStore.getState().addNode('vcf', { x: 40, y: 20 })
    useSynthStore.getState().onConnect({
      source: id,
      target: id2,
      sourceHandle: 'audio',
      targetHandle: 'audio',
    })

    expect(localStorage.getItem('synth-storage')).toBeNull()
    vi.advanceTimersByTime(1000)

    const raw = localStorage.getItem('synth-storage')
    expect(raw).toBeTruthy()
    const parsed = JSON.parse(raw!) as {
      state: { nodes: unknown[]; edges: unknown[] }
    }
    expect(parsed.state.nodes.length).toBe(2)
    expect(parsed.state.edges.length).toBe(1)
  })

  it('AC5: addNode creates typed module defaults', () => {
    const id = useSynthStore.getState().addNode('env', { x: 0, y: 0 })
    const nodeRow = useSynthStore.getState().nodes.find((n) => n.id === id)
    expect(nodeRow?.type).toBe('env')
    expect(nodeRow?.data).toMatchObject({ moduleType: 'env', attack: 0.05 })
  })

  it('rejects control source into audio input', () => {
    const nodes = [node('env', 'env'), node('vca', 'vca')]
    expect(
      isValidConnection(
        {
          source: 'env',
          target: 'vca',
          sourceHandle: 'cv',
          targetHandle: 'audio',
        },
        nodes,
        [],
      ),
    ).toBe(false)
  })

  it('allows ENV into VCA amplitude', () => {
    const nodes = [node('env', 'env'), node('vca', 'vca')]
    expect(
      isValidConnection(
        {
          source: 'env',
          target: 'vca',
          sourceHandle: 'cv',
          targetHandle: 'amplitude',
        },
        nodes,
        [],
      ),
    ).toBe(true)
  })

  it('loadPatch replaces the graph', () => {
    useSynthStore.getState().addNode('vco', { x: 0, y: 0 })
    useSynthStore.getState().loadPatch(
      [
        {
          id: 'out1',
          type: 'out',
          position: { x: 0, y: 0 },
          data: { moduleType: 'out', level: 0.8 },
        },
      ],
      [],
    )
    const types = useSynthStore.getState().nodes.map((n) => n.type)
    expect(types).toEqual(['out'])
  })
})
