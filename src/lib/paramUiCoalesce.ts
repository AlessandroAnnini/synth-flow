import type { SynthNodeData } from '@/types'

type Flush = (nodeId: string, patch: Partial<SynthNodeData>) => void

/** Pending store patches not yet flushed (last value wins per node). */
const pendingByNode = new Map<string, Partial<SynthNodeData>>()
let rafId = 0
let flushFn: Flush | null = null

/** Merge in-flight MIDI UI patches onto node data so syncGraph does not stomp Tone. */
export function mergePendingParams(
  nodeId: string,
  data: SynthNodeData,
): SynthNodeData {
  const patch = pendingByNode.get(nodeId)
  if (!patch) return data
  return { ...(data as object), ...(patch as object) } as SynthNodeData
}

/**
 * Coalesce param → store writes to one rAF tick (last value wins per node).
 */
export function scheduleParamUiUpdate(
  nodeId: string,
  patch: Partial<SynthNodeData>,
  flush: Flush,
): void {
  flushFn = flush
  const prev = pendingByNode.get(nodeId) ?? {}
  pendingByNode.set(nodeId, {
    ...(prev as object),
    ...(patch as object),
  } as Partial<SynthNodeData>)
  if (rafId !== 0) return
  rafId = requestAnimationFrame(() => {
    rafId = 0
    const batch = new Map(pendingByNode)
    pendingByNode.clear()
    const run = flushFn
    flushFn = null
    if (!run) return
    for (const [id, p] of batch) {
      run(id, p)
    }
  })
}

/** Test helper: clear coalesce state. */
export function resetParamUiCoalesce(): void {
  if (rafId !== 0) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
  pendingByNode.clear()
  flushFn = null
}

/** Test helper: inspect pending map size. */
export function pendingParamUiCount(): number {
  return pendingByNode.size
}
