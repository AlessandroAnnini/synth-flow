import {
  BaseEdge,
  type EdgeProps,
  getBezierPath,
} from '@xyflow/react'
import { isModHandle } from '@/types'

export function AudioCableEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  targetHandleId,
}: EdgeProps) {
  const [path] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  })

  const mod = isModHandle(targetHandleId)
  // Audio selected stroke follows --brand; mod stays amber (CV coding)
  const stroke = selected
    ? mod
      ? '#fbbf24'
      : 'var(--brand)'
    : mod
      ? '#d97706'
      : '#a3a3a3'

  return (
    <BaseEdge
      id={id}
      path={path}
      style={{
        stroke,
        strokeWidth: selected ? 2.5 : 2,
      }}
    />
  )
}
