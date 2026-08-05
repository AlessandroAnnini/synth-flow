import { describe, expect, it, vi } from 'vitest'
import { applyConnections } from '@/lib/audioConnectionManager'
import type { ToneBundle } from '@/lib/audioNodeFactory'

describe('audio connection manager', () => {
  it('connects audioOut to audioIn for audio edges', () => {
    const connect = vi.fn()
    const disconnect = vi.fn()
    const audioOut = { connect, disconnect }
    const audioIn = { connect, disconnect }
    const bundles = new Map<string, ToneBundle>([
      [
        'a',
        {
          audioOut: audioOut as unknown as ToneBundle['audioOut'],
          dispose: () => {},
          update: () => {},
        },
      ],
      [
        'b',
        {
          audioIn: audioIn as unknown as ToneBundle['audioIn'],
          audioOut: audioOut as unknown as ToneBundle['audioOut'],
          dispose: () => {},
          update: () => {},
        },
      ],
    ])

    applyConnections(bundles, [
      { id: 'e1', source: 'a', target: 'b', type: 'audioCable' },
    ])

    expect(disconnect).toHaveBeenCalled()
    expect(connect).toHaveBeenCalledWith(audioIn)
  })

  it('routes audioOut to MIX channel inputs', () => {
    const connect = vi.fn()
    const disconnect = vi.fn()
    const audioOut = { connect, disconnect }
    const inA = { id: 'inA' }
    const inB = { id: 'inB' }
    const bundles = new Map<string, ToneBundle>([
      [
        'vco',
        {
          audioOut: audioOut as unknown as ToneBundle['audioOut'],
          dispose: () => {},
          update: () => {},
        },
      ],
      [
        'mix',
        {
          audioIns: {
            inA: inA as unknown as ToneBundle['audioIn'],
            inB: inB as unknown as ToneBundle['audioIn'],
          },
          dispose: () => {},
          update: () => {},
        },
      ],
    ])

    applyConnections(bundles, [
      {
        id: 'e1',
        source: 'vco',
        target: 'mix',
        targetHandle: 'inA',
        type: 'audioCable',
      },
    ])

    expect(connect).toHaveBeenCalledWith(inA)
    expect(connect).not.toHaveBeenCalledWith(inB)
  })

  it('routes controlOut to mod handle targets', () => {
    const connect = vi.fn()
    const disconnect = vi.fn()
    const controlOut = { connect, disconnect }
    const amp = {} as AudioParam
    const bundles = new Map<string, ToneBundle>([
      [
        'env',
        {
          controlOut: controlOut as unknown as ToneBundle['controlOut'],
          dispose: () => {},
          update: () => {},
        },
      ],
      [
        'vca',
        {
          modIns: { amplitude: amp },
          dispose: () => {},
          update: () => {},
        },
      ],
    ])

    applyConnections(bundles, [
      {
        id: 'e1',
        source: 'env',
        target: 'vca',
        targetHandle: 'amplitude',
        type: 'audioCable',
      },
    ])

    expect(connect).toHaveBeenCalledWith(amp)
  })

  it('survives a second rewire after an edge is removed', () => {
    const connect = vi.fn()
    const disconnect = vi.fn()
    const audioOut = { connect, disconnect }
    const audioIn = { connect, disconnect }
    const bundles = new Map<string, ToneBundle>([
      [
        'a',
        {
          audioOut: audioOut as unknown as ToneBundle['audioOut'],
          dispose: () => {},
          update: () => {},
        },
      ],
      [
        'b',
        {
          audioIn: audioIn as unknown as ToneBundle['audioIn'],
          dispose: () => {},
          update: () => {},
        },
      ],
    ])

    applyConnections(bundles, [
      { id: 'e1', source: 'a', target: 'b', type: 'audioCable' },
    ])
    expect(() => applyConnections(bundles, [])).not.toThrow()
  })
})
