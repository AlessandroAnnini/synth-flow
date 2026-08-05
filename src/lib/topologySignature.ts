import type { SynthEdge, SynthNode } from '@/types'

/** Stable key for node ids + types + edge wiring (ignores param values / positions). */
export function topologySignature(nodes: SynthNode[], edges: SynthEdge[]): string {
  const ids = nodes
    .map((n) => `${n.id}:${n.data.moduleType ?? n.type}`)
    .sort()
    .join(',')
  const edgeKeys = edges
    .map((e) =>
      [e.id, e.source, e.target, e.sourceHandle ?? '', e.targetHandle ?? ''].join('|'),
    )
    .sort()
    .join(';')
  return `${ids}#${edgeKeys}`
}
