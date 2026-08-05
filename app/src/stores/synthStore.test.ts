import { beforeEach, describe, expect, it } from 'vitest'
import { isValidConnection, useSynthStore } from '@/stores/synthStore'

describe('graph-store acceptance', () => {
  beforeEach(() => {
    localStorage.clear()
    useSynthStore.setState({ nodes: [], edges: [] })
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
        [],
      ),
    ).toBe(false)
  })

  it('AC3: rejects duplicate exact edges', () => {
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
        edges,
      ),
    ).toBe(false)
  })

  it('AC4: persists nodes and edges to synth-storage', () => {
    const id = useSynthStore.getState().addNode('vco', { x: 10, y: 20 })
    useSynthStore.getState().onConnect({
      source: id,
      target: id,
      sourceHandle: null,
      targetHandle: null,
    })
    // self-loop rejected — add a second node for a valid edge
    const id2 = useSynthStore.getState().addNode('vcf', { x: 40, y: 20 })
    useSynthStore.getState().onConnect({
      source: id,
      target: id2,
      sourceHandle: null,
      targetHandle: null,
    })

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
    const node = useSynthStore.getState().nodes.find((n) => n.id === id)
    expect(node?.type).toBe('env')
    expect(node?.data).toMatchObject({ moduleType: 'env', attack: 0.05 })
  })
})
