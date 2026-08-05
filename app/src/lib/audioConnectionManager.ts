import type { SynthEdge } from '@/types'
import type { ToneBundle } from '@/lib/audioNodeFactory'

/** Rewire Tone graph from React Flow edges (disconnect-all then connect). */
export function applyConnections(
  bundles: Map<string, ToneBundle>,
  edges: SynthEdge[],
): void {
  for (const bundle of bundles.values()) {
    try {
      bundle.output.disconnect()
    } catch {
      /* already disconnected */
    }
  }

  for (const edge of edges) {
    const source = bundles.get(edge.source)
    const target = bundles.get(edge.target)
    if (!source || !target?.input) continue
    source.output.connect(target.input)
  }
}
