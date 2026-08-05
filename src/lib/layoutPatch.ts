import dagre from '@dagrejs/dagre'
import {
  isControlSource,
  isCvHandle,
  isModHandle,
  type ModuleType,
  type SynthEdge,
  type SynthNode,
} from '@/types'

const DEFAULT_W = 200
const DEFAULT_H = 160
const SCOPE_W = 280
const SCOPE_H = 220

/** Clear gap between module edges (horizontal / between ranks). */
export const GAP_X = 96
/** Clear gap between module edges (vertical / within a rank). */
export const GAP_Y = 64
/** Nodes whose left edges are within this are treated as one column. */
const COLUMN_TOLERANCE = 40
/** Extra pad around an audio cable Y band when clearing blockers. */
const CABLE_BAND = 28

type Sized = {
  node: SynthNode
  width: number
  height: number
}

function moduleTypeOf(node: SynthNode): ModuleType | undefined {
  return (node.data?.moduleType ?? node.type) as ModuleType | undefined
}

function nodeSize(node: SynthNode): { width: number; height: number } {
  const measured = node.measured
  const width =
    node.width ?? measured?.width ?? (node.type === 'scope' ? SCOPE_W : DEFAULT_W)
  const height =
    node.height ??
    measured?.height ??
    (node.type === 'scope' ? SCOPE_H : DEFAULT_H)
  return { width, height }
}

function isControlModule(node: SynthNode): boolean {
  return isControlSource(moduleTypeOf(node))
}

/**
 * Horizontal gravity within a column (by audio ports, not mod jacks):
 * no audio in → right (sources / CV); no audio out → left (sinks); both → center.
 */
export function columnAlign(type: ModuleType | undefined): 'left' | 'center' | 'right' {
  switch (type) {
    case 'out':
      return 'left'
    case 'vco':
    case 'noise':
    case 'lfo':
    case 'env':
    case 'att':
      return 'right'
    case 'vcf':
    case 'vca':
    case 'scope':
    case 'mix':
    default:
      return 'center'
  }
}

function alignInColumn(
  cursorX: number,
  colWidth: number,
  itemWidth: number,
  align: 'left' | 'center' | 'right',
): number {
  if (align === 'left') return cursorX
  if (align === 'right') return cursorX + colWidth - itemWidth
  return cursorX + (colWidth - itemWidth) / 2
}

/** Cluster nodes into columns by overlapping horizontal spans. */
function clusterColumns(items: Sized[]): Sized[][] {
  const sorted = [...items].sort(
    (a, b) =>
      a.node.position.x - b.node.position.x ||
      a.node.position.y - b.node.position.y,
  )
  const columns: Sized[][] = []
  for (const item of sorted) {
    const last = columns[columns.length - 1]
    if (!last) {
      columns.push([item])
      continue
    }
    const colLeft = Math.min(...last.map((i) => i.node.position.x))
    const colRight = Math.max(...last.map((i) => i.node.position.x + i.width))
    const itemLeft = item.node.position.x
    const itemRight = itemLeft + item.width
    const overlaps =
      itemLeft < colRight + COLUMN_TOLERANCE &&
      itemRight > colLeft - COLUMN_TOLERANCE
    if (overlaps) {
      last.push(item)
    } else {
      columns.push([item])
    }
  }
  return columns
}

/**
 * Pack columns so every pair of modules has at least GAP_X / GAP_Y clear space,
 * with port-aware horizontal alignment inside each column.
 */
function enforceSpacing(
  nodes: SynthNode[],
  sizes: Map<string, { width: number; height: number }>,
): SynthNode[] {
  if (nodes.length === 0) return nodes

  const items: Sized[] = nodes.map((n) => {
    const size = sizes.get(n.id) ?? nodeSize(n)
    return {
      node: { ...n, position: { ...n.position } },
      width: size.width,
      height: size.height,
    }
  })

  const columns = clusterColumns(items)
  const originY = Math.min(...items.map((i) => i.node.position.y))
  let cursorX = Math.min(...items.map((i) => i.node.position.x))

  for (const col of columns) {
    col.sort((a, b) => a.node.position.y - b.node.position.y)
    let y = originY
    const colWidth = Math.max(...col.map((i) => i.width))
    for (const item of col) {
      item.node.position.x = alignInColumn(
        cursorX,
        colWidth,
        item.width,
        columnAlign(moduleTypeOf(item.node)),
      )
      item.node.position.y = y
      y += item.height + GAP_Y
    }
    cursorX += colWidth + GAP_X
  }

  return items.map((i) => i.node)
}

function dagreLayoutAudio(
  audioNodes: SynthNode[],
  audioEdges: SynthEdge[],
  sizes: Map<string, { width: number; height: number }>,
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>()
  if (audioNodes.length === 0) return positions

  const g = new dagre.graphlib.Graph()
  g.setDefaultEdgeLabel(() => ({}))
  g.setGraph({
    rankdir: 'LR',
    nodesep: GAP_Y,
    ranksep: GAP_X,
    marginx: 24,
    marginy: 24,
  })

  for (const node of audioNodes) {
    const size = sizes.get(node.id) ?? nodeSize(node)
    g.setNode(node.id, { width: size.width, height: size.height })
  }
  for (const edge of audioEdges) {
    if (!g.hasNode(edge.source) || !g.hasNode(edge.target)) continue
    g.setEdge(edge.source, edge.target, { weight: 2 })
  }

  dagre.layout(g)

  for (const node of audioNodes) {
    const laid = g.node(node.id)
    const size = sizes.get(node.id) ?? nodeSize(node)
    if (!laid || typeof laid.x !== 'number' || typeof laid.y !== 'number') {
      positions.set(node.id, { ...node.position })
      continue
    }
    positions.set(node.id, {
      x: laid.x - size.width / 2,
      y: laid.y - size.height / 2,
    })
  }
  return positions
}

/** mod id → every audio/CV target it drives (a mod may fan out to several). */
function targetsByModulator(
  edges: SynthEdge[],
  controlIds: Set<string>,
): Map<string, string[]> {
  const byMod = new Map<string, string[]>()
  for (const edge of edges) {
    const h = edge.targetHandle
    if (!isModHandle(h) && !isCvHandle(h)) continue
    if (!controlIds.has(edge.source)) continue
    const list = byMod.get(edge.source) ?? []
    if (!list.includes(edge.target)) list.push(edge.target)
    byMod.set(edge.source, list)
  }
  return byMod
}

/**
 * Park ENV/LFO left of the *leftmost* module they modulate (same Y).
 * One placement per modulator — fan-out (ENV→VCF+VCA) no longer overwrites
 * itself into a fight between targets.
 * Multiple mods that share a leftmost target stack downward.
 */
function placeModulatorsLeftOfTargets(
  edges: SynthEdge[],
  controlIds: Set<string>,
  sizes: Map<string, { width: number; height: number }>,
  positions: Map<string, { x: number; y: number }>,
): void {
  const byMod = targetsByModulator(edges, controlIds)
  // Group mods by their leftmost target so stacks stay tidy
  const modsByLeftTarget = new Map<string, string[]>()
  const placedControls = new Set<string>()

  for (const [modId, targets] of byMod) {
    let leftId: string | null = null
    let leftX = Infinity
    for (const tid of targets) {
      const p = positions.get(tid)
      if (!p) continue
      if (p.x < leftX) {
        leftX = p.x
        leftId = tid
      }
    }
    if (!leftId) continue
    const list = modsByLeftTarget.get(leftId) ?? []
    list.push(modId)
    modsByLeftTarget.set(leftId, list)
  }

  for (const [targetId, modIds] of modsByLeftTarget) {
    const targetPos = positions.get(targetId)
    if (!targetPos) continue

    let y = targetPos.y
    for (const modId of modIds) {
      const modSize = sizes.get(modId) ?? { width: DEFAULT_W, height: DEFAULT_H }
      positions.set(modId, {
        x: targetPos.x - modSize.width - GAP_X,
        y,
      })
      y += modSize.height + GAP_Y
      placedControls.add(modId)
    }
  }

  // Orphans: stack under left-most audio module
  const orphans = [...controlIds].filter((id) => !placedControls.has(id))
  if (orphans.length === 0) return

  let anchorX = Infinity
  let y = 40
  for (const [id, p] of positions) {
    if (controlIds.has(id)) continue
    const s = sizes.get(id) ?? { width: DEFAULT_W, height: DEFAULT_H }
    if (p.x < anchorX) {
      anchorX = p.x
      y = p.y + s.height + GAP_Y
    }
  }
  if (!Number.isFinite(anchorX)) anchorX = 40
  for (const modId of orphans) {
    const modSize = sizes.get(modId) ?? { width: DEFAULT_W, height: DEFAULT_H }
    positions.set(modId, { x: anchorX, y })
    y += modSize.height + GAP_Y
  }
}

function boxOf(
  node: SynthNode,
  sizes: Map<string, { width: number; height: number }>,
) {
  const s = sizes.get(node.id) ?? nodeSize(node)
  return { x: node.position.x, y: node.position.y, w: s.width, h: s.height }
}

/**
 * If a modulator overlaps another module, stack it *below* that module
 * (same column) instead of sliding further left. Sliding left created a
 * long ENV|VCO|VCF|VCA staircase; stacking yields VCO/ENV | VCF | VCA | OUT.
 */
function resolveModulatorOverlaps(
  nodes: SynthNode[],
  controlIds: Set<string>,
  sizes: Map<string, { width: number; height: number }>,
): SynthNode[] {
  const byId = new Map(
    nodes.map((n) => [n.id, { ...n, position: { ...n.position } }]),
  )

  for (let pass = 0; pass < 8; pass++) {
    let moved = false
    for (const id of controlIds) {
      const mod = byId.get(id)
      if (!mod) continue
      const modBox = boxOf(mod, sizes)
      for (const other of byId.values()) {
        if (other.id === id) continue
        const otherBox = boxOf(other, sizes)
        if (modulesHaveClearGap(modBox, otherBox)) continue
        mod.position.x = otherBox.x
        mod.position.y = otherBox.y + otherBox.h + GAP_Y
        moved = true
        break
      }
    }
    if (!moved) break
  }

  return nodes.map((n) => byId.get(n.id) ?? n)
}

/** Snap every audio-chain module to the same top Y (kills dagre height stagger). */
function alignAudioBaseline(
  nodes: SynthNode[],
  controlIds: Set<string>,
): SynthNode[] {
  const audio = nodes.filter((n) => !controlIds.has(n.id))
  if (audio.length === 0) return nodes
  const baseline = Math.min(...audio.map((n) => n.position.y))
  return nodes.map((n) =>
    controlIds.has(n.id)
      ? n
      : { ...n, position: { ...n.position, y: baseline } },
  )
}

/**
 * If a module sits in the horizontal span of an audio cable and overlaps its
 * Y band, push it below the corridor (keeps SCOPE→VCA clear of ENV, etc.).
 */
function clearAudioCorridors(
  nodes: SynthNode[],
  edges: SynthEdge[],
  sizes: Map<string, { width: number; height: number }>,
): SynthNode[] {
  const byId = new Map(
    nodes.map((n) => [n.id, { ...n, position: { ...n.position } }]),
  )

  for (let pass = 0; pass < 4; pass++) {
    let moved = false
    for (const edge of edges) {
      if (isModHandle(edge.targetHandle) || isCvHandle(edge.targetHandle)) continue
      const src = byId.get(edge.source)
      const tgt = byId.get(edge.target)
      if (!src || !tgt) continue
      const sw = sizes.get(src.id) ?? nodeSize(src)
      const tw = sizes.get(tgt.id) ?? nodeSize(tgt)

      const srcRight = src.position.x + sw.width
      const tgtLeft = tgt.position.x
      if (tgtLeft - srcRight < GAP_X * 0.5) continue // adjacent — no middle column

      const spanLeft = srcRight
      const spanRight = tgtLeft
      // Audio jacks sit near the top of modules (~18%)
      const srcPortY = src.position.y + sw.height * 0.18
      const tgtPortY = tgt.position.y + tw.height * 0.18
      const bandTop = Math.min(srcPortY, tgtPortY) - CABLE_BAND
      const bandBot = Math.max(srcPortY, tgtPortY) + CABLE_BAND

      for (const node of byId.values()) {
        if (node.id === src.id || node.id === tgt.id) continue
        const nw = sizes.get(node.id) ?? nodeSize(node)
        const nx1 = node.position.x
        const nx2 = nx1 + nw.width
        const ny1 = node.position.y
        const ny2 = ny1 + nw.height

        const inSpan = nx1 < spanRight && nx2 > spanLeft
        const inBand = ny1 < bandBot + GAP_Y && ny2 > bandTop
        if (!inSpan || !inBand) continue

        const clearY = bandBot + GAP_Y
        if (ny1 < clearY) {
          node.position.y = clearY
          moved = true
        }
      }
    }
    if (!moved) break
  }

  return nodes.map((n) => byId.get(n.id) ?? n)
}

/** Left-to-right layout: audio backbone + modulators parked left of targets. */
export function layoutPatch(
  nodes: SynthNode[],
  edges: SynthEdge[],
): SynthNode[] {
  if (nodes.length === 0) return nodes

  const sizes = new Map<string, { width: number; height: number }>()
  for (const node of nodes) {
    sizes.set(node.id, nodeSize(node))
  }

  const controlIds = new Set(
    nodes.filter(isControlModule).map((n) => n.id),
  )
  const audioNodes = nodes.filter((n) => !controlIds.has(n.id))
  const audioEdges = edges.filter(
    (e) => !controlIds.has(e.source) && !controlIds.has(e.target),
  )

  // 1) Layout + pack audio chain alone so modulators don't get absorbed into ranks
  const audioPositions = dagreLayoutAudio(audioNodes, audioEdges, sizes)
  const audioPlaced = audioNodes.map((node) => {
    const p = audioPositions.get(node.id)
    return p ? { ...node, position: { ...p } } : node
  })
  const audioSpaced = enforceSpacing(audioPlaced, sizes)
  const audioCleared = clearAudioCorridors(audioSpaced, audioEdges, sizes)
  const audioFinal = enforceSpacing(audioCleared, sizes)

  const positions = new Map<string, { x: number; y: number }>()
  for (const node of audioFinal) {
    positions.set(node.id, { ...node.position })
  }

  // 2) Park CV sources left of leftmost target; stack under audio if they collide
  placeModulatorsLeftOfTargets(edges, controlIds, sizes, positions)

  const combined = nodes.map((node) => {
    const p = positions.get(node.id)
    return p ? { ...node, position: { ...p } } : node
  })
  const resolved = resolveModulatorOverlaps(combined, controlIds, sizes)
  const cleared = clearAudioCorridors(resolved, edges, sizes)
  // Corridor clears can nudge Y — re-flatten the audio backbone
  return alignAudioBaseline(cleared, controlIds)
}

/** True if two axis-aligned rects have at least gapX or gapY clear separation. */
export function modulesHaveClearGap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
  gapX = GAP_X,
  gapY = GAP_Y,
): boolean {
  const sepH = a.x + a.w + gapX <= b.x || b.x + b.w + gapX <= a.x
  const sepV = a.y + a.h + gapY <= b.y || b.y + b.h + gapY <= a.y
  return sepH || sepV
}
