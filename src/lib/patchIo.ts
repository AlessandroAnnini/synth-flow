import type { MidiBindingTarget } from '@/lib/midiCcMap'
import type { ModuleType, ScopeFftSize, SynthEdge, SynthNode, SynthNodeData } from '@/types'

const SCOPE_FFT: ScopeFftSize[] = [128, 256, 512, 1024]

function asModuleType(v: unknown): ModuleType | null {
  return v === 'vco' ||
    v === 'vcf' ||
    v === 'vca' ||
    v === 'env' ||
    v === 'lfo' ||
    v === 'out' ||
    v === 'scope' ||
    v === 'mix' ||
    v === 'noise' ||
    v === 'att'
    ? v
    : null
}

/** Align type/data and fill missing SCOPE fields for old patches / storage. */
export function normalizeNode(node: SynthNode): SynthNode {
  const fromData = asModuleType(node.data?.moduleType)
  const fromType = asModuleType(node.type)
  const moduleType = fromData ?? fromType
  if (!moduleType) return node

  let data = node.data as SynthNodeData
  if (moduleType === 'scope') {
    const raw = data as { fftSize?: number; freeze?: boolean; freqScale?: string }
    const fftSize = SCOPE_FFT.includes(raw.fftSize as ScopeFftSize)
      ? (raw.fftSize as ScopeFftSize)
      : 256
    data = {
      moduleType: 'scope',
      fftSize,
      freeze: Boolean(raw.freeze),
      freqScale: raw.freqScale === 'lin' ? 'lin' : 'log',
    }
  } else if (moduleType === 'env') {
    const raw = data as Partial<{
      delay: number
      attack: number
      hold: number
      decay: number
      sustain: number
      release: number
      showResponse: boolean
    }>
    data = {
      moduleType: 'env',
      delay: Number.isFinite(raw.delay) ? Number(raw.delay) : 0,
      attack: Number.isFinite(raw.attack) ? Number(raw.attack) : 0.05,
      hold: Number.isFinite(raw.hold) ? Number(raw.hold) : 0,
      decay: Number.isFinite(raw.decay) ? Number(raw.decay) : 0.2,
      sustain: Number.isFinite(raw.sustain) ? Number(raw.sustain) : 0.6,
      release: Number.isFinite(raw.release) ? Number(raw.release) : 0.3,
      showResponse: Boolean(raw.showResponse),
    }
  } else if (moduleType === 'att') {
    const raw = data as { depth?: number }
    data = {
      moduleType: 'att',
      depth: Number.isFinite(raw.depth) ? Number(raw.depth) : 0.35,
    }
  } else if (!data || data.moduleType !== moduleType) {
    data = { ...data, moduleType } as SynthNodeData
  }

  return {
    ...node,
    type: moduleType,
    data,
  }
}

export function normalizeNodes(nodes: SynthNode[]): SynthNode[] {
  return nodes.map(normalizeNode)
}

export type PatchMidi = {
  bindings: Record<string, MidiBindingTarget>
  keyboardPortId: string | null
  controlPortId: string | null
}

/** Normalized patch after parse (v1 files get empty midi). */
export type PatchFile = {
  version: 1 | 2
  nodes: SynthNode[]
  edges: SynthEdge[]
  midi: PatchMidi
}

export const EMPTY_PATCH_MIDI: PatchMidi = {
  bindings: {},
  keyboardPortId: null,
  controlPortId: null,
}

/** Persist stable RF fields only (drop selection / drag / internals). */
export function sanitizeNode(node: SynthNode): SynthNode {
  const next: SynthNode = {
    id: node.id,
    type: node.type,
    position: { ...node.position },
    data: structuredClone(node.data),
  }
  if (typeof node.width === 'number') next.width = node.width
  if (typeof node.height === 'number') next.height = node.height
  return next
}

export function sanitizeEdge(edge: SynthEdge): SynthEdge {
  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    sourceHandle: edge.sourceHandle ?? undefined,
    targetHandle: edge.targetHandle ?? undefined,
    type: edge.type ?? 'audioCable',
  }
}

function isBindingTarget(v: unknown): v is MidiBindingTarget {
  if (!v || typeof v !== 'object') return false
  const t = v as MidiBindingTarget
  return typeof t.nodeId === 'string' && typeof t.param === 'string'
}

function parseMidi(raw: unknown): PatchMidi {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_PATCH_MIDI }
  const m = raw as Partial<PatchMidi>
  const bindings: Record<string, MidiBindingTarget> = {}
  if (m.bindings && typeof m.bindings === 'object') {
    for (const [key, target] of Object.entries(m.bindings)) {
      if (isBindingTarget(target)) bindings[key] = target
    }
  }
  return {
    bindings,
    keyboardPortId:
      typeof m.keyboardPortId === 'string' || m.keyboardPortId === null
        ? m.keyboardPortId
        : null,
    controlPortId:
      typeof m.controlPortId === 'string' || m.controlPortId === null
        ? m.controlPortId
        : null,
  }
}

export function serializePatch(
  nodes: SynthNode[],
  edges: SynthEdge[],
  midi: PatchMidi = EMPTY_PATCH_MIDI,
): string {
  const file = {
    version: 2 as const,
    nodes: nodes.map(sanitizeNode),
    edges: edges.map(sanitizeEdge),
    midi: {
      bindings: { ...midi.bindings },
      keyboardPortId: midi.keyboardPortId,
      controlPortId: midi.controlPortId,
    },
  }
  return JSON.stringify(file, null, 2)
}

export function parsePatch(raw: string): PatchFile {
  const data = JSON.parse(raw) as Record<string, unknown>
  if (!data || !Array.isArray(data.nodes) || !Array.isArray(data.edges)) {
    throw new Error('Invalid patch file')
  }
  const version = data.version === 2 ? 2 : 1
  return {
    version,
    nodes: normalizeNodes(data.nodes as SynthNode[]),
    edges: data.edges as SynthEdge[],
    midi: version === 2 ? parseMidi(data.midi) : { ...EMPTY_PATCH_MIDI },
  }
}

export function downloadPatch(
  nodes: SynthNode[],
  edges: SynthEdge[],
  midi: PatchMidi = EMPTY_PATCH_MIDI,
  name = 'patch.json',
) {
  const blob = new Blob([serializePatch(nodes, edges, midi)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}
