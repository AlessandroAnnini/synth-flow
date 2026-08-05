import { memo } from 'react'
import { type NodeProps } from '@xyflow/react'
import { AppSelect } from '@/components/AppSelect'
import { ModuleShell, ParamRow } from '@/components/nodes/moduleShell'
import { WaveformBadge } from '@/components/WaveformBadge'
import { useSynthStore } from '@/stores/synthStore'
import type { SynthNode, VcoData, WaveformType } from '@/types'

const waves: WaveformType[] = ['sine', 'square', 'triangle', 'sawtooth']

export const VCONode = memo(function VCONode({
  id,
  data,
  selected,
}: NodeProps<SynthNode>) {
  const updateNodeData = useSynthStore((s) => s.updateNodeData)
  const d = data as VcoData
  const set = (patch: Partial<VcoData>) => updateNodeData(id, patch)

  return (
    <ModuleShell
      title="VCO"
      moduleType="vco"
      selected={selected}
      ports={{ audioOut: true, modIns: ['frequency'] }}
    >
      <label className="flex flex-col gap-1">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Wave</span>
        <AppSelect
          inNode
          value={d.waveform}
          onValueChange={(v) => set({ waveform: v as WaveformType })}
          options={waves.map((w) => ({ value: w, label: w }))}
          aria-label="Waveform"
        />
      </label>
      <WaveformBadge waveform={d.waveform} />
      <ParamRow
        label="Pitch"
        nodeId={id}
        param="pitch"
        value={d.pitch}
        min={24}
        max={96}
        step={1}
        onChange={(pitch) => set({ pitch })}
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
      <ParamRow
        label="Tune"
        nodeId={id}
        param="tune"
        value={d.tune}
        min={-100}
        max={100}
        step={1}
        onChange={(tune) => set({ tune })}
      />
      <ParamRow
        label="Pan"
        nodeId={id}
        param="pan"
        value={d.pan}
        min={-1}
        max={1}
        onChange={(pan) => set({ pan })}
      />
    </ModuleShell>
  )
})
