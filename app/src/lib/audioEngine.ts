import * as Tone from 'tone'
import { applyConnections } from '@/lib/audioConnectionManager'
import { createToneBundle, type ToneBundle } from '@/lib/audioNodeFactory'
import type { SynthEdge, SynthNode } from '@/types'

export type AudioEngine = {
  init: () => Promise<void>
  dispose: () => void
  updateNodes: (nodes: SynthNode[]) => void
  updateConnections: (edges: SynthEdge[]) => void
  togglePlay: () => void
  isReady: () => boolean
  isPlaying: () => boolean
  triggerEnvelope: (nodeId: string) => void
}

export function createAudioEngine(): AudioEngine {
  const bundles = new Map<string, ToneBundle>()
  let ready = false
  let playing = false
  let nodes: SynthNode[] = []
  let edges: SynthEdge[] = []

  const rebuildConnections = () => {
    applyConnections(bundles, edges)
    const sources = new Set(edges.map((e) => e.source))
    for (const [id, bundle] of bundles) {
      if (!sources.has(id)) {
        try {
          bundle.output.connect(Tone.getDestination())
        } catch {
          /* already connected */
        }
      }
    }
  }


  return {
    async init() {
      await Tone.start()
      Tone.getDestination().volume.value = -Infinity
      ready = true
    },
    dispose() {
      for (const b of bundles.values()) b.dispose()
      bundles.clear()
      ready = false
      playing = false
    },
    updateNodes(next) {
      nodes = next
      const ids = new Set(next.map((n) => n.id))
      for (const id of [...bundles.keys()]) {
        if (!ids.has(id)) {
          bundles.get(id)?.dispose()
          bundles.delete(id)
        }
      }
      for (const node of next) {
        const existing = bundles.get(node.id)
        if (existing) {
          existing.update(node.data)
        } else {
          bundles.set(node.id, createToneBundle(node))
        }
      }
      rebuildConnections()
      if (playing) {
        for (const node of nodes) {
          if (node.data.moduleType === 'vco') bundles.get(node.id)?.start?.()
        }
      }
    },
    updateConnections(next) {
      edges = next
      rebuildConnections()
    },
    togglePlay() {
      if (!ready) return
      playing = !playing
      if (playing) {
        Tone.getDestination().volume.rampTo(0, 0.05)
        for (const node of nodes) {
          if (node.data.moduleType === 'vco') bundles.get(node.id)?.start?.()
        }
        if (!nodes.some((n) => n.data.moduleType === 'vco')) {
          const t = new Tone.Oscillator(440, 'sine').toDestination()
          t.start()
          t.stop('+0.2')
          t.onstop = () => t.dispose()
        }
      } else {
        Tone.getDestination().volume.value = -Infinity
        for (const b of bundles.values()) b.stop?.()
      }
    },
    isReady: () => ready,
    isPlaying: () => playing,
    triggerEnvelope(nodeId) {
      bundles.get(nodeId)?.triggerEnvelope?.()
    },
  }
}
