import { memo } from 'react'
import { type NodeProps } from '@xyflow/react'
import { ModuleShell, ParamRow } from '@/components/nodes/moduleShell'
import { useSynthStore } from '@/stores/synthStore'
import type { AttData, SynthNode } from '@/types'

export const AttNode = memo(function AttNode({
  id,
  data,
  selected,
}: NodeProps<SynthNode>) {
  const updateNodeData = useSynthStore((s) => s.updateNodeData)
  const d = data as AttData
  const set = (patch: Partial<AttData>) => updateNodeData(id, patch)

  return (
    <ModuleShell
      title="ATT"
      moduleType="att"
      selected={selected}
      ports={{ controlIn: true, controlOut: true }}
    >
      <ParamRow
        label="Depth"
        nodeId={id}
        param="depth"
        value={d.depth}
        min={-1}
        max={1}
        step={0.01}
        onChange={(depth) => set({ depth })}
      />
      <p className="text-[9px] leading-snug text-muted-foreground">
        −1 invert · 0 mute · +1 unity
      </p>
    </ModuleShell>
  )
})
