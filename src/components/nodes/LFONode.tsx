import { memo } from 'react'
import { type NodeProps } from '@xyflow/react'
import { AppSelect } from '@/components/AppSelect'
import { ModuleShell, ParamRow } from '@/components/nodes/moduleShell'
import { useSynthStore } from '@/stores/synthStore'
import type { LfoData, SynthNode, WaveformType } from '@/types'

const waves: WaveformType[] = ['sine', 'triangle', 'square', 'sawtooth']

export const LFONode = memo(function LFONode({
  id,
  data,
  selected,
}: NodeProps<SynthNode>) {
  const updateNodeData = useSynthStore((s) => s.updateNodeData)
  const d = data as LfoData
  const set = (patch: Partial<LfoData>) => updateNodeData(id, patch)

  return (
    <ModuleShell
      title="LFO"
      moduleType="lfo"
      selected={selected}
      ports={{ controlOut: true }}
    >
      <label className="flex flex-col gap-1">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Wave</span>
        <AppSelect
          inNode
          value={d.waveform}
          onValueChange={(v) => set({ waveform: v as WaveformType })}
          options={waves.map((w) => ({ value: w, label: w }))}
          aria-label="LFO waveform"
        />
      </label>
      <ParamRow
        label="Rate"
        nodeId={id}
        param="rate"
        value={d.rate}
        min={0.05}
        max={20}
        onChange={(rate) => set({ rate })}
      />
      <ParamRow
        label="Min"
        nodeId={id}
        param="min"
        value={d.min}
        min={-2000}
        max={8000}
        step={1}
        onChange={(min) => set({ min })}
      />
      <ParamRow
        label="Max"
        nodeId={id}
        param="max"
        value={d.max}
        min={-2000}
        max={12000}
        step={1}
        onChange={(max) => set({ max })}
      />
    </ModuleShell>
  )
})
