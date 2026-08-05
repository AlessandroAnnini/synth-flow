import { memo } from 'react'
import { type NodeProps } from '@xyflow/react'
import { AppSelect } from '@/components/AppSelect'
import { ModuleShell, ParamRow } from '@/components/nodes/moduleShell'
import { useSynthStore } from '@/stores/synthStore'
import type { NoiseColor, NoiseData, SynthNode } from '@/types'

const colors: NoiseColor[] = ['white', 'pink', 'brown']

export const NoiseNode = memo(function NoiseNode({
  id,
  data,
  selected,
}: NodeProps<SynthNode>) {
  const updateNodeData = useSynthStore((s) => s.updateNodeData)
  const d = data as NoiseData
  const set = (patch: Partial<NoiseData>) => updateNodeData(id, patch)

  return (
    <ModuleShell
      title="NOISE"
      moduleType="noise"
      selected={selected}
      ports={{ audioOut: true }}
    >
      <label className="flex flex-col gap-1">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
          Type
        </span>
        <AppSelect
          inNode
          value={d.noiseType}
          onValueChange={(v) => set({ noiseType: v as NoiseColor })}
          options={colors.map((c) => ({ value: c, label: c }))}
          aria-label="Noise type"
        />
      </label>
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
