import {
  BaseEdge,
  type EdgeProps,
  getBezierPath,
} from '@xyflow/react'

export function AudioCableEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
}: EdgeProps) {
  const [path] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  })

  return (
    <BaseEdge
      id={id}
      path={path}
      style={{
        stroke: selected ? '#34d399' : '#a3a3a3',
        strokeWidth: selected ? 2.5 : 2,
      }}
    />
  )
}
