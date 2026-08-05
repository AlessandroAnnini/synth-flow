import { describe, expect, it } from 'vitest'
import { createStarterPatch } from '@/lib/starterPatch'
import {
  EMPTY_PATCH_MIDI,
  normalizeNode,
  parsePatch,
  sanitizeNode,
  serializePatch,
} from '@/lib/patchIo'
import type { SynthNode } from '@/types'

describe('patch Io', () => {
  it('round-trips graph + midi as version 2', () => {
    const patch = createStarterPatch()
    const midi = {
      bindings: {
        'port-a|0|74': { nodeId: 'vcf1', param: 'cutoff' as const },
      },
      keyboardPortId: 'keys-1',
      controlPortId: 'knobs-1',
    }
    const raw = serializePatch(patch.nodes, patch.edges, midi)
    const loaded = parsePatch(raw)
    expect(loaded.version).toBe(2)
    expect(loaded.nodes).toHaveLength(patch.nodes.length)
    expect(loaded.edges).toHaveLength(patch.edges.length)
    expect(loaded.midi).toEqual(midi)
  })

  it('accepts legacy version 1 without midi', () => {
    const patch = createStarterPatch()
    const legacy = JSON.stringify({
      version: 1,
      nodes: patch.nodes,
      edges: patch.edges,
    })
    const loaded = parsePatch(legacy)
    expect(loaded.version).toBe(1)
    expect(loaded.midi).toEqual(EMPTY_PATCH_MIDI)
  })

  it('strips transient node fields on serialize', () => {
    const node = {
      id: 'vco1',
      type: 'vco',
      position: { x: 1, y: 2 },
      data: {
        moduleType: 'vco',
        waveform: 'sine',
        pitch: 60,
        level: 0.5,
        pan: 0,
        tune: 0,
      },
      selected: true,
      dragging: true,
      width: 220,
      height: 180,
    } as SynthNode
    const clean = sanitizeNode(node)
    expect(clean).toEqual({
      id: 'vco1',
      type: 'vco',
      position: { x: 1, y: 2 },
      data: node.data,
      width: 220,
      height: 180,
    })
    expect(clean).not.toHaveProperty('selected')
  })

  it('rejects invalid JSON shape', () => {
    expect(() => parsePatch('{"nodes":[]}')).toThrow(/Invalid patch/)
  })

  it('normalizes incomplete SCOPE nodes', () => {
    const raw = {
      id: 's1',
      type: 'scope',
      position: { x: 0, y: 0 },
      data: { moduleType: 'scope' },
    } as SynthNode
    const n = normalizeNode(raw)
    expect(n.data).toEqual({
      moduleType: 'scope',
      fftSize: 256,
      freeze: false,
      freqScale: 'log',
    })
  })
})
