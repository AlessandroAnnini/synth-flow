import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type EdgeChange,
  type NodeChange,
} from '@xyflow/react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { ModuleType, SynthEdge, SynthNode, SynthNodeData } from '@/types'
import { STORAGE_KEY } from '@/types'

export type SynthStore = {
  nodes: SynthNode[]
  edges: SynthEdge[]
  onNodesChange: (changes: NodeChange<SynthNode>[]) => void
  onEdgesChange: (changes: EdgeChange<SynthEdge>[]) => void
  onConnect: (connection: Connection) => void
  addNode: (type: ModuleType, position: { x: number; y: number }) => string
  removeNode: (id: string) => void
  updateNodeData: (id: string, data: Partial<SynthNodeData>) => void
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
  }
}

let idSeq = 0
export const nextNodeId = () => `node_${Date.now()}_${idSeq++}`

export const isValidConnection = (
  connection: Connection,
  edges: SynthEdge[],
): boolean => {
  if (!connection.source || !connection.target) return false
  if (connection.source === connection.target) return false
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
        if (!isValidConnection(connection, get().edges)) return
        set({ edges: addEdge({ ...connection, type: 'audioCable' }, get().edges) })
      },
      addNode: (type, position) => {
        const id = nextNodeId()
        const node: SynthNode = {
          id,
          type,
          position,
          data: defaultData(type),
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
    }),

    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ nodes: state.nodes, edges: state.edges }),
    },
  ),
)
