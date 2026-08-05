import { describe, expect, it, vi } from 'vitest'
import { applyConnections } from '@/lib/audioConnectionManager'
import type { ToneBundle } from '@/lib/audioNodeFactory'

describe('audio connection manager', () => {
  it('connects source output to target input for each edge', () => {
    const connect = vi.fn()
    const disconnect = vi.fn()
    const bundles = new Map<string, ToneBundle>([
      [
        'a',
        {
          output: { connect, disconnect } as unknown as ToneBundle['output'],
          dispose: () => {},
          update: () => {},
        },
      ],
      [
        'b',
        {
          input: { connect, disconnect } as unknown as ToneBundle['input'],
          output: { connect, disconnect } as unknown as ToneBundle['output'],
          dispose: () => {},
          update: () => {},
        },
      ],
    ])

    applyConnections(bundles, [
      { id: 'e1', source: 'a', target: 'b', type: 'audioCable' },
    ])

    expect(disconnect).toHaveBeenCalled()
    expect(connect).toHaveBeenCalled()
  })
})
