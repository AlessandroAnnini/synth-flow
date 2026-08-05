import { describe, expect, it, vi } from 'vitest'
import { applyConnections } from '@/lib/audioConnectionManager'
import type { ToneBundle } from '@/lib/audioNodeFactory'
import { isValidConnection } from '@/stores/synthStore'
import type { ModuleType, SynthNode } from '@/types'

const n = (id: string, type: ModuleType): SynthNode =>
  ({
    id,
    type,
    position: { x: 0, y: 0 },
    data: { moduleType: type },
  }) as SynthNode

const allModules: ModuleType[] = [
  'vco',
  'noise',
  'mix',
  'vcf',
  'vca',
  'env',
  'lfo',
  'att',
  'out',
  'scope',
]

/** Legal audio routes (source → target on audio handle). */
const audioRoutes: [ModuleType, ModuleType][] = [
  ['vco', 'vcf'],
  ['vco', 'vca'],
  ['vco', 'out'],
  ['vco', 'scope'],
  ['noise', 'vcf'],
  ['noise', 'vca'],
  ['noise', 'out'],
  ['noise', 'scope'],
  ['mix', 'vcf'],
  ['mix', 'vca'],
  ['mix', 'out'],
  ['mix', 'scope'],
  ['vcf', 'vcf'],
  ['vcf', 'vca'],
  ['vcf', 'out'],
  ['vcf', 'scope'],
  ['vca', 'vcf'],
  ['vca', 'vca'],
  ['vca', 'out'],
  ['vca', 'scope'],
  ['scope', 'vcf'],
  ['scope', 'vca'],
  ['scope', 'out'],
  ['scope', 'scope'],
]

/** Legal CV routes (control → mod / cv handle). */
const cvRoutes: { source: ModuleType; target: ModuleType; handle: string }[] = [
  { source: 'env', target: 'vca', handle: 'amplitude' },
  { source: 'env', target: 'vcf', handle: 'cutoff' },
  { source: 'env', target: 'vco', handle: 'frequency' },
  { source: 'lfo', target: 'vca', handle: 'amplitude' },
  { source: 'lfo', target: 'vcf', handle: 'cutoff' },
  { source: 'lfo', target: 'vco', handle: 'frequency' },
  { source: 'att', target: 'vca', handle: 'amplitude' },
  { source: 'att', target: 'vcf', handle: 'cutoff' },
  { source: 'lfo', target: 'att', handle: 'cv' },
  { source: 'env', target: 'att', handle: 'cv' },
]

describe('patch link rules', () => {
  it('allows every documented audio route', () => {
    for (const [source, target] of audioRoutes) {
      const nodes = [n('a', source), n('b', target)]
      expect(
        isValidConnection(
          {
            source: 'a',
            target: 'b',
            sourceHandle: 'audio',
            targetHandle: 'audio',
          },
          nodes,
          [],
        ),
        `${source} → ${target} audio`,
      ).toBe(true)
    }
  })

  it('allows every documented CV route', () => {
    for (const route of cvRoutes) {
      const nodes = [n('a', route.source), n('b', route.target)]
      expect(
        isValidConnection(
          {
            source: 'a',
            target: 'b',
            sourceHandle: 'cv',
            targetHandle: route.handle,
          },
          nodes,
          [],
        ),
        `${route.source} → ${route.target}.${route.handle}`,
      ).toBe(true)
    }
  })

  it('rejects control sources into audio inputs', () => {
    for (const source of ['env', 'lfo', 'att'] as ModuleType[]) {
      for (const target of ['vcf', 'vca', 'out', 'scope'] as ModuleType[]) {
        expect(
          isValidConnection(
            {
              source: 'a',
              target: 'b',
              sourceHandle: 'cv',
              targetHandle: 'audio',
            },
            [n('a', source), n('b', target)],
            [],
          ),
        ).toBe(false)
      }
    }
  })

  it('allows audio into MIX channel handles only', () => {
    for (const handle of ['inA', 'inB'] as const) {
      expect(
        isValidConnection(
          {
            source: 'a',
            target: 'b',
            sourceHandle: 'audio',
            targetHandle: handle,
          },
          [n('a', 'vco'), n('b', 'mix')],
          [],
        ),
        `vco → mix.${handle}`,
      ).toBe(true)
    }
    expect(
      isValidConnection(
        {
          source: 'a',
          target: 'b',
          sourceHandle: 'audio',
          targetHandle: 'audio',
        },
        [n('a', 'vco'), n('b', 'mix')],
        [],
      ),
    ).toBe(false)
  })

  it('rejects cables into sources that have no audio in', () => {
    for (const target of ['vco', 'noise', 'env', 'lfo', 'att'] as ModuleType[]) {
      expect(
        isValidConnection(
          {
            source: 'a',
            target: 'b',
            sourceHandle: 'audio',
            targetHandle: 'audio',
          },
          [n('a', 'vco'), n('b', target)],
          [],
        ),
      ).toBe(false)
    }
  })

  it('rejects OUT as a source', () => {
    expect(
      isValidConnection(
        {
          source: 'a',
          target: 'b',
          sourceHandle: 'audio',
          targetHandle: 'audio',
        },
        [n('a', 'out'), n('b', 'vca')],
        [],
      ),
    ).toBe(false)
  })

  it('rejects a second cable onto the same mod handle', () => {
    const nodes = [n('env', 'env'), n('lfo', 'lfo'), n('vca', 'vca')]
    const edges = [
      {
        id: 'e1',
        source: 'env',
        target: 'vca',
        targetHandle: 'amplitude',
      },
    ]
    expect(
      isValidConnection(
        {
          source: 'lfo',
          target: 'vca',
          sourceHandle: 'cv',
          targetHandle: 'amplitude',
        },
        nodes,
        edges,
      ),
    ).toBe(false)
  })

  it('rejects mod handles the target does not expose', () => {
    expect(
      isValidConnection(
        {
          source: 'a',
          target: 'b',
          sourceHandle: 'cv',
          targetHandle: 'amplitude',
        },
        [n('a', 'env'), n('b', 'out')],
        [],
      ),
    ).toBe(false)
  })

  it('matrix: every module pair is classified (no silent fallthrough)', () => {
    for (const source of allModules) {
      for (const target of allModules) {
        if (source === target) continue
        const nodes = [n('a', source), n('b', target)]
        const audioOk = isValidConnection(
          {
            source: 'a',
            target: 'b',
            sourceHandle: 'audio',
            targetHandle: 'audio',
          },
          nodes,
          [],
        )
        const ampOk = isValidConnection(
          {
            source: 'a',
            target: 'b',
            sourceHandle: 'cv',
            targetHandle: 'amplitude',
          },
          nodes,
          [],
        )
        expect(typeof audioOk).toBe('boolean')
        expect(typeof ampOk).toBe('boolean')
      }
    }
  })
})

describe('patch link audio wiring', () => {
  const jack = () => {
    const connect = vi.fn()
    const disconnect = vi.fn()
    return { connect, disconnect, node: { connect, disconnect } }
  }

  it('wires full voice VCO→VCF→VCA→OUT plus ENV amp and LFO cutoff', () => {
    const vco = jack()
    const vcfIn = jack()
    const vcfOut = jack()
    const vcfCutoff = {}
    const vcaIn = jack()
    const vcaOut = jack()
    const vcaAmp = {}
    const outIn = jack()
    const env = jack()
    const lfo = jack()

    const bundles = new Map<string, ToneBundle>([
      [
        'vco1',
        {
          audioOut: vco.node as never,
          dispose: () => {},
          update: () => {},
        },
      ],
      [
        'vcf1',
        {
          audioIn: vcfIn.node as never,
          audioOut: vcfOut.node as never,
          modIns: { cutoff: vcfCutoff as never },
          dispose: () => {},
          update: () => {},
        },
      ],
      [
        'vca1',
        {
          audioIn: vcaIn.node as never,
          audioOut: vcaOut.node as never,
          modIns: { amplitude: vcaAmp as never },
          dispose: () => {},
          update: () => {},
        },
      ],
      [
        'out1',
        {
          audioIn: outIn.node as never,
          dispose: () => {},
          update: () => {},
        },
      ],
      [
        'env1',
        {
          controlOut: env.node as never,
          dispose: () => {},
          update: () => {},
        },
      ],
      [
        'lfo1',
        {
          controlOut: lfo.node as never,
          dispose: () => {},
          update: () => {},
        },
      ],
    ])

    const edges = [
      {
        id: 'e1',
        source: 'vco1',
        target: 'vcf1',
        targetHandle: 'audio',
        type: 'audioCable',
      },
      {
        id: 'e2',
        source: 'vcf1',
        target: 'vca1',
        targetHandle: 'audio',
        type: 'audioCable',
      },
      {
        id: 'e3',
        source: 'vca1',
        target: 'out1',
        targetHandle: 'audio',
        type: 'audioCable',
      },
      {
        id: 'e4',
        source: 'env1',
        target: 'vca1',
        targetHandle: 'amplitude',
        type: 'audioCable',
      },
      {
        id: 'e5',
        source: 'lfo1',
        target: 'vcf1',
        targetHandle: 'cutoff',
        type: 'audioCable',
      },
    ]

    applyConnections(bundles, edges)

    expect(vco.connect).toHaveBeenCalledWith(vcfIn.node)
    expect(vcfOut.connect).toHaveBeenCalledWith(vcaIn.node)
    expect(vcaOut.connect).toHaveBeenCalledWith(outIn.node)
    expect(env.connect).toHaveBeenCalledWith(vcaAmp)
    expect(lfo.connect).toHaveBeenCalledWith(vcfCutoff)

    applyConnections(
      bundles,
      edges.filter((e) => e.id !== 'e5'),
    )
    expect(env.connect).toHaveBeenCalledTimes(2)
    expect(vco.connect).toHaveBeenCalledTimes(2)
  })

  it('wires LFO → ATT → VCF cutoff', () => {
    const lfo = jack()
    const attIn = { id: 'attIn' }
    const attOut = jack()
    const cutoff = { id: 'cutoff' }
    const bundles = new Map<string, ToneBundle>([
      [
        'lfo1',
        {
          controlOut: lfo.node as never,
          dispose: () => {},
          update: () => {},
        },
      ],
      [
        'att1',
        {
          controlIn: attIn as never,
          controlOut: attOut.node as never,
          dispose: () => {},
          update: () => {},
        },
      ],
      [
        'vcf1',
        {
          modIns: { cutoff: cutoff as never },
          dispose: () => {},
          update: () => {},
        },
      ],
    ])

    applyConnections(bundles, [
      {
        id: 'e1',
        source: 'lfo1',
        target: 'att1',
        targetHandle: 'cv',
        type: 'audioCable',
      },
      {
        id: 'e2',
        source: 'att1',
        target: 'vcf1',
        targetHandle: 'cutoff',
        type: 'audioCable',
      },
    ])

    expect(lfo.connect).toHaveBeenCalledWith(attIn)
    expect(attOut.connect).toHaveBeenCalledWith(cutoff)
  })
})
