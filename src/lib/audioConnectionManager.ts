import type { SynthEdge } from '@/types'
import { isCvHandle, isMixHandle, isModHandle } from '@/types'
import type { ToneBundle } from '@/lib/audioNodeFactory'

type Connectable = {
  connect: (dest: unknown) => unknown
  disconnect: (dest?: unknown) => unknown
}

type LiveConn = {
  source: Connectable
  dest: unknown
}

const liveConnections: LiveConn[] = []

/** Drop tracked wires (call on engine dispose / full teardown). */
export function resetConnections(): void {
  for (const { source, dest } of liveConnections) {
    try {
      source.disconnect(dest)
    } catch {
      try {
        source.disconnect()
      } catch {
        /* */
      }
    }
  }
  liveConnections.length = 0
}

function safeDisconnectAll(node: Connectable | undefined) {
  if (!node) return
  try {
    node.disconnect()
  } catch {
    /* already disconnected */
  }
}

function safeConnect(source: Connectable, dest: unknown) {
  try {
    source.connect(dest)
    liveConnections.push({ source, dest })
  } catch (err) {
    console.warn('[audio] connect failed', err)
  }
}

/** Rewire Tone graph from React Flow edges. Honors audio vs mod target handles. */
export function applyConnections(
  bundles: Map<string, ToneBundle>,
  edges: SynthEdge[],
): void {
  for (const { source, dest } of liveConnections) {
    try {
      source.disconnect(dest)
    } catch {
      try {
        source.disconnect()
      } catch {
        /* */
      }
    }
  }
  liveConnections.length = 0

  for (const bundle of bundles.values()) {
    safeDisconnectAll(bundle.audioOut as Connectable | undefined)
    safeDisconnectAll(bundle.controlOut as Connectable | undefined)
  }

  for (const edge of edges) {
    const source = bundles.get(edge.source)
    const target = bundles.get(edge.target)
    if (!source || !target) continue

    const handle = edge.targetHandle ?? 'audio'

    if (isModHandle(handle)) {
      const modIn = target.modIns?.[handle]
      const cv = source.controlOut ?? source.audioOut
      if (!cv || !modIn) continue
      safeConnect(cv as Connectable, modIn)
      continue
    }

    if (isCvHandle(handle)) {
      const cvIn = target.controlIn
      const cv = source.controlOut ?? source.audioOut
      if (!cv || !cvIn) continue
      safeConnect(cv as Connectable, cvIn)
      continue
    }

    if (!source.audioOut) continue
    const dest = isMixHandle(handle)
      ? target.audioIns?.[handle]
      : target.audioIn
    if (dest) safeConnect(source.audioOut as Connectable, dest)
  }
}

export function amplitudeModulatedTargets(edges: SynthEdge[]): Set<string> {
  return new Set(
    edges.filter((e) => e.targetHandle === 'amplitude').map((e) => e.target),
  )
}
