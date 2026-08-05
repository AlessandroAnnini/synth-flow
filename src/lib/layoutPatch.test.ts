import { describe, expect, it } from 'vitest'
import {
  GAP_X,
  GAP_Y,
  columnAlign,
  layoutPatch,
  modulesHaveClearGap,
} from '@/lib/layoutPatch'
import { DEMO_PATCHES } from '@/lib/demoPatches'
import { createStarterPatch } from '@/lib/starterPatch'
import type { SynthEdge, SynthNode } from '@/types'

describe('layoutPatch', () => {
  it('orders the starter audio chain left to right', () => {
    const { nodes, edges } = createStarterPatch()
    const laid = layoutPatch(nodes, edges)
    const byId = Object.fromEntries(laid.map((n) => [n.id, n]))

    expect(byId.vco1!.position.x).toBeLessThan(byId.vcf1!.position.x)
    expect(byId.vcf1!.position.x).toBeLessThan(byId.vca1!.position.x)
    expect(byId.vca1!.position.x).toBeLessThan(byId.out1!.position.x)
  })

  it('does not stack nodes on the same position', () => {
    const { nodes, edges } = createStarterPatch()
    const laid = layoutPatch(nodes, edges)
    const keys = laid.map((n) => `${n.position.x},${n.position.y}`)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('parks modulators left of their targets', () => {
    const { nodes, edges } = createStarterPatch()
    const laid = layoutPatch(nodes, edges)
    const byId = Object.fromEntries(laid.map((n) => [n.id, n]))

    // LFO→VCO vibrato: left of VCO (CV approaches from the left)
    expect(byId.lfo1!.position.x + 200).toBeLessThanOrEqual(
      byId.vco1!.position.x + 1,
    )
    expect(
      Math.abs(byId.lfo1!.position.y - byId.vco1!.position.y),
    ).toBeLessThan(GAP_Y + 8)
    // ENV→VCA: left of VCA
    expect(byId.env1!.position.x + 200).toBeLessThanOrEqual(
      byId.vca1!.position.x + 1,
    )
  })

  it('aligns by port role within a column', () => {
    expect(columnAlign('vco')).toBe('right')
    expect(columnAlign('noise')).toBe('right')
    expect(columnAlign('lfo')).toBe('right')
    expect(columnAlign('env')).toBe('right')
    expect(columnAlign('out')).toBe('left')
    expect(columnAlign('scope')).toBe('center')
    expect(columnAlign('vcf')).toBe('center')
    expect(columnAlign('mix')).toBe('center')
    expect(columnAlign('att')).toBe('right')
  })

  it('keeps ENV out of the SCOPE→VCA audio corridor', () => {
    const scope: SynthNode = {
      id: 'scope1',
      type: 'scope',
      position: { x: 0, y: 0 },
      width: 280,
      height: 220,
      data: {
        moduleType: 'scope',
        fftSize: 256,
        freeze: false,
        freqScale: 'log',
      },
    }
    const nodes: SynthNode[] = [
      {
        id: 'vco1',
        type: 'vco',
        position: { x: 0, y: 0 },
        data: {
          moduleType: 'vco',
          waveform: 'sawtooth',
          pitch: 48,
          level: 0.7,
          pan: 0,
          tune: 0,
        },
      },
      {
        id: 'vcf1',
        type: 'vcf',
        position: { x: 0, y: 0 },
        data: {
          moduleType: 'vcf',
          filterType: 'lowpass',
          cutoff: 600,
          resonance: 3,
          mix: 1,
        },
      },
      scope,
      {
        id: 'vca1',
        type: 'vca',
        position: { x: 0, y: 0 },
        data: { moduleType: 'vca', gain: 0.85, muted: false },
      },
      {
        id: 'out1',
        type: 'out',
        position: { x: 0, y: 0 },
        data: { moduleType: 'out', level: 0.8 },
      },
      {
        id: 'env1',
        type: 'env',
        position: { x: 0, y: 0 },
        data: {
          moduleType: 'env',
          delay: 0,
          attack: 0.02,
          hold: 0,
          decay: 0.2,
          sustain: 0.55,
          release: 0.4,
        },
      },
    ]
    const edges: SynthEdge[] = [
      {
        id: 'e1',
        source: 'vco1',
        target: 'vcf1',
        sourceHandle: 'audio',
        targetHandle: 'audio',
      },
      {
        id: 'e2',
        source: 'vcf1',
        target: 'scope1',
        sourceHandle: 'audio',
        targetHandle: 'audio',
      },
      {
        id: 'e3',
        source: 'scope1',
        target: 'vca1',
        sourceHandle: 'audio',
        targetHandle: 'audio',
      },
      {
        id: 'e4',
        source: 'vca1',
        target: 'out1',
        sourceHandle: 'audio',
        targetHandle: 'audio',
      },
      {
        id: 'e5',
        source: 'env1',
        target: 'vca1',
        sourceHandle: 'cv',
        targetHandle: 'amplitude',
      },
    ]

    const laid = layoutPatch(nodes, edges)
    const byId = Object.fromEntries(laid.map((n) => [n.id, n]))
    const scopeBox = {
      x: byId.scope1!.position.x,
      y: byId.scope1!.position.y,
      w: 280,
      h: 220,
    }
    const vcaBox = {
      x: byId.vca1!.position.x,
      y: byId.vca1!.position.y,
      w: 200,
      h: 160,
    }
    const envBox = {
      x: byId.env1!.position.x,
      y: byId.env1!.position.y,
      w: 200,
      h: 160,
    }

    // ENV sits left of VCA; must not sit in the SCOPE→VCA cable band
    expect(envBox.x + envBox.w).toBeLessThanOrEqual(vcaBox.x + 1)
    const spanLeft = scopeBox.x + scopeBox.w
    const spanRight = vcaBox.x
    const inMiddleColumn =
      envBox.x + envBox.w > spanLeft && envBox.x < spanRight
    const cableY = Math.min(
      scopeBox.y + scopeBox.h * 0.18,
      vcaBox.y + vcaBox.h * 0.18,
    )
    const overlapsCableBand =
      envBox.y < cableY + 40 && envBox.y + envBox.h > cableY - 40
    expect(inMiddleColumn && overlapsCableBand).toBe(false)
  })



  it('keeps a clear gap between every pair of modules', () => {
    const { nodes, edges } = createStarterPatch()
    const laid = layoutPatch(nodes, edges)
    const boxes = laid.map((n) => ({
      id: n.id,
      x: n.position.x,
      y: n.position.y,
      w: n.width ?? n.measured?.width ?? 200,
      h: n.height ?? n.measured?.height ?? 160,
    }))

    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        expect(
          modulesHaveClearGap(boxes[i]!, boxes[j]!, GAP_X, GAP_Y),
          `${boxes[i]!.id} overlaps ${boxes[j]!.id}`,
        ).toBe(true)
      }
    }
  })

  it('returns empty unchanged', () => {
    expect(layoutPatch([], [])).toEqual([])
  })

  it('stacks multi-target ENV under VCO for classic piano (not a long staircase)', () => {
    const demo = DEMO_PATCHES.find((d) => d.id === 'piano')
    expect(demo).toBeDefined()
    const { nodes, edges } = demo!.create()
    // Simulate measured heights like the live canvas (tall ENV/VCF curves)
    const sized = nodes.map((n) => {
      const tall = n.type === 'env' || n.type === 'vcf'
      return {
        ...n,
        measured: { width: 200, height: tall ? 320 : n.type === 'vco' ? 240 : 120 },
      }
    })
    const laid = layoutPatch(sized, edges)
    const byId = Object.fromEntries(laid.map((n) => [n.id, n]))

    // Audio backbone shares a top baseline (no VCA/OUT staircase)
    const audioYs = ['vco1', 'vcf1', 'vca1', 'out1'].map(
      (id) => byId[id]!.position.y,
    )
    expect(Math.max(...audioYs) - Math.min(...audioYs)).toBeLessThan(2)

    // ENV shares VCO column and sits below it
    expect(Math.abs(byId.env1!.position.x - byId.vco1!.position.x)).toBeLessThan(
      40,
    )
    expect(byId.env1!.position.y).toBeGreaterThan(
      byId.vco1!.position.y + 100,
    )
  })
})
