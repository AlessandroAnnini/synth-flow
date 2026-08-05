import { memo } from 'react'
import { type NodeProps } from '@xyflow/react'
import { ModuleShell, ParamRow } from '@/components/nodes/moduleShell'
import { useSynthStore } from '@/stores/synthStore'
import type { MixData, SynthNode } from '@/types'

export const MixNode = memo(function MixNode({
  id,
  data,
  selected,
}: NodeProps<SynthNode>) {
  const updateNodeData = useSynthStore((s) => s.updateNodeData)
  const d = data as MixData
  const set = (patch: Partial<MixData>) => updateNodeData(id, patch)

  return (
    <ModuleShell
      title="MIX"
      moduleType="mix"
      selected={selected}
      ports={{
        audioChannels: [
          { id: 'inA', top: '28%', title: 'in A' },
          { id: 'inB', top: '55%', title: 'in B' },
        ],
        audioOut: true,
      }}
    >
      <ParamRow
        label="A"
        nodeId={id}
        param="gainA"
        value={d.gainA}
        min={0}
        max={1}
        onChange={(gainA) => set({ gainA })}
      />
      <ParamRow
        label="B"
        nodeId={id}
        param="gainB"
        value={d.gainB}
        min={0}
        max={1}
        onChange={(gainB) => set({ gainB })}
      />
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
