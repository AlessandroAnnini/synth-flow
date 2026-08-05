import { memo } from 'react'
import { type NodeProps } from '@xyflow/react'
import { ModuleShell, ParamRow } from '@/components/nodes/moduleShell'
import { useSynthStore } from '@/stores/synthStore'
import type { SynthNode, VcaData } from '@/types'

export const VCANode = memo(function VCANode({
  id,
  data,
  selected,
}: NodeProps<SynthNode>) {
  const updateNodeData = useSynthStore((s) => s.updateNodeData)
  const d = data as VcaData
  const set = (patch: Partial<VcaData>) => updateNodeData(id, patch)

  return (
    <ModuleShell
      title="VCA"
      moduleType="vca"
      selected={selected}
      ports={{ audioIn: true, audioOut: true, modIns: ['amplitude'] }}
    >
      <ParamRow
        label="Gain"
        nodeId={id}
        param="gain"
        value={d.gain}
        min={0}
        max={1}
        onChange={(gain) => set({ gain })}
      />
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={d.muted}
          onChange={(e) => set({ muted: e.target.checked })}
        />
        <span>Mute</span>
      </label>
    </ModuleShell>
  )
})
