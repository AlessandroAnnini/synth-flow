import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type EdgeChange,
  type NodeChange,
} from '@xyflow/react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createDebouncedJSONStorage } from '@/lib/debouncedStorage'
import { layoutPatch } from '@/lib/layoutPatch'
import { normalizeNodes } from '@/lib/patchIo'
import type { ModuleType, SynthEdge, SynthNode, SynthNodeData } from '@/types'
import {
  MOD_PORTS,
  STORAGE_KEY,
  STORAGE_VERSION,
  isControlSource,
  isCvHandle,
  isMixHandle,
  isModHandle,
  rejectsAudioIn,
} from '@/types'

export type SynthStore = {
  nodes: SynthNode[]
  edges: SynthEdge[]
  onNodesChange: (changes: NodeChange<SynthNode>[]) => void
  onEdgesChange: (changes: EdgeChange<SynthEdge>[]) => void
  onConnect: (connection: Connection) => void
  addNode: (type: ModuleType, position: { x: number; y: number }) => string
  removeNode: (id: string) => void
  updateNodeData: (id: string, data: Partial<SynthNodeData>) => void
  loadPatch: (nodes: SynthNode[], edges: SynthEdge[]) => void
  /** Left-to-right dagre tidy of module positions. */
  arrangeNodes: () => void
}

const defaultData = (type: ModuleType): SynthNodeData => {
  switch (type) {
    case 'vco':
      return {
        moduleType: 'vco',
        waveform: 'sawtooth',
        pitch: 69,
        level: 0.7,
        pan: 0,
        tune: 0,
      }
    case 'vcf':
      return {
        moduleType: 'vcf',
        filterType: 'lowpass',
        cutoff: 1200,
        resonance: 1,
        mix: 1,
        showResponse: false,
      }
    case 'scope':
      return {
        moduleType: 'scope',
        fftSize: 256,
        freeze: false,
        freqScale: 'log',
      }
    case 'vca':
      return { moduleType: 'vca', gain: 0.8, muted: false }
    case 'env':
      return {
        moduleType: 'env',
        delay: 0,
        attack: 0.05,
        hold: 0,
        decay: 0.2,
        sustain: 0.6,
        release: 0.3,
      }
    case 'lfo':
      return {
        moduleType: 'lfo',
        waveform: 'sine',
        rate: 1,
        // Normalized CV by default (−1…1); use ±Hz when wiring to VCO frequency
        min: -1,
        max: 1,
      }
    case 'out':
      return { moduleType: 'out', level: 0.8 }
    case 'mix':
      return { moduleType: 'mix', gainA: 0.7, gainB: 0.7, level: 0.85 }
    case 'noise':
      return { moduleType: 'noise', noiseType: 'white', level: 0.35 }
    case 'att':
      return { moduleType: 'att', depth: 0.35 }
  }
}

let idSeq = 0
export const nextNodeId = () => `node_${Date.now()}_${idSeq++}`

type ConnectionLike = {
  source: string | null | undefined
  target: string | null | undefined
  sourceHandle?: string | null
  targetHandle?: string | null
}

export const isValidConnection = (
  connection: ConnectionLike,
  nodes: SynthNode[],
  edges: SynthEdge[],
): boolean => {
  if (!connection.source || !connection.target) return false
  if (connection.source === connection.target) return false

  const sourceNode = nodes.find((n) => n.id === connection.source)
  const targetNode = nodes.find((n) => n.id === connection.target)
  if (!sourceNode || !targetNode) return false

  const targetHandle = connection.targetHandle ?? 'audio'
  const sourceType = sourceNode.type as ModuleType
  const targetType = targetNode.type as ModuleType
  const sourceIsControl = isControlSource(sourceType)

  if (isModHandle(targetHandle)) {
    if (!sourceIsControl) return false
    const allowed = MOD_PORTS[targetType]
    if (!allowed?.includes(targetHandle)) return false
    const taken = edges.some(
      (e) => e.target === connection.target && e.targetHandle === targetHandle,
    )
    if (taken) return false
  } else if (isCvHandle(targetHandle)) {
    // ATT cv in — only from control sources, one cable
    if (!sourceIsControl) return false
    if (targetType !== 'att') return false
    const taken = edges.some(
      (e) => e.target === connection.target && e.targetHandle === 'cv',
    )
    if (taken) return false
  } else if (isMixHandle(targetHandle)) {
    if (sourceIsControl) return false
    if (sourceType === 'out') return false
    if (targetType !== 'mix') return false
  } else {
    // default audio handle
    if (sourceIsControl) return false
    if (sourceType === 'out') return false
    if (targetType === 'mix') return false // MIX requires inA / inB
    if (rejectsAudioIn(targetType)) return false
  }

  const duplicate = edges.some(
    (e) =>
      e.source === connection.source &&
      e.target === connection.target &&
      (e.sourceHandle ?? null) === (connection.sourceHandle ?? null) &&
      (e.targetHandle ?? null) === (connection.targetHandle ?? null),
  )
  return !duplicate
}

export const useSynthStore = create<SynthStore>()(
  persist(
    (set, get) => ({
      nodes: [],
      edges: [],
      onNodesChange: (changes) =>
        set({ nodes: applyNodeChanges(changes, get().nodes) }),
      onEdgesChange: (changes) =>
        set({ edges: applyEdgeChanges(changes, get().edges) }),
      onConnect: (connection) => {
        if (!isValidConnection(connection, get().nodes, get().edges)) return
        set({ edges: addEdge({ ...connection, type: 'audioCable' }, get().edges) })
      },
      addNode: (type, position) => {
        const id = nextNodeId()
        const node: SynthNode = {
          id,
          type,
          position,
          data: defaultData(type),
          ...(type === 'scope' ? { width: 280, height: 220 } : {}),
        }
        set({ nodes: [...get().nodes, node] })
        return id
      },
      removeNode: (id) =>
        set({
          nodes: get().nodes.filter((n) => n.id !== id),
          edges: get().edges.filter((e) => e.source !== id && e.target !== id),
        }),
      updateNodeData: (id, data) =>
        set({
          nodes: get().nodes.map((n) =>
            n.id === id ? { ...n, data: { ...n.data, ...data } as SynthNodeData } : n,
          ),
        }),
      loadPatch: (nodes, edges) =>
        set({ nodes: normalizeNodes(nodes), edges }),
      arrangeNodes: () => {
        const { nodes, edges } = get()
        set({ nodes: layoutPatch(nodes, edges) })
      },
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createDebouncedJSONStorage(() => localStorage, 1000),
      partialize: (state) => ({ nodes: state.nodes, edges: state.edges }),
      migrate: () => ({ nodes: [], edges: [] }),
      onRehydrateStorage: () => (state) => {
        if (!state?.nodes?.length) return
        state.nodes = normalizeNodes(state.nodes)
      },
    },
  ),
)
