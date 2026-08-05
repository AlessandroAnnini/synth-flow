import { memo } from 'react'
import { type NodeProps } from '@xyflow/react'
import { ModuleShell, ParamRow } from '@/components/nodes/moduleShell'
import { useSynthStore } from '@/stores/synthStore'
import type { OutData, SynthNode } from '@/types'

export const OUTNode = memo(function OUTNode({
  id,
  data,
  selected,
}: NodeProps<SynthNode>) {
  const updateNodeData = useSynthStore((s) => s.updateNodeData)
  const d = data as OutData
  const set = (patch: Partial<OutData>) => updateNodeData(id, patch)

  return (
    <ModuleShell
      title="OUT"
      moduleType="out"
      selected={selected}
      ports={{ audioIn: true }}
    >
      <ParamRow
        label="Level"
        nodeId={id}
        param="level"
        value={d.level}
        min={0}
        max={1}
        onChange={(level) => set({ level })}
      />
    </ModuleShell>
  )
})
