import { type NodeProps } from '@xyflow/react'
import { ModuleShell, ParamRow } from '@/components/nodes/moduleShell'
import { WaveformBadge } from '@/components/WaveformBadge'
import { useSynthStore } from '@/stores/synthStore'
import type { SynthNode, VcoData, WaveformType } from '@/types'

const waves: WaveformType[] = ['sine', 'square', 'triangle', 'sawtooth']

export function VCONode({ id, data, selected }: NodeProps<SynthNode>) {
  const updateNodeData = useSynthStore((s) => s.updateNodeData)
  const d = data as VcoData
  const set = (patch: Partial<VcoData>) => updateNodeData(id, patch)

  return (
    <ModuleShell title="VCO" selected={selected}>
      <label className="flex flex-col gap-1">
        <span className="text-[10px] uppercase tracking-wider text-zinc-500">Wave</span>
        <select
          className="rounded border border-zinc-700 bg-zinc-950 px-1 py-0.5"
          value={d.waveform}
          onChange={(e) => set({ waveform: e.target.value as WaveformType })}
        >
          {waves.map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </select>
      </label>
      <WaveformBadge waveform={d.waveform} />
      <ParamRow label="Pitch" value={d.pitch} min={24} max={96} step={1} onChange={(pitch) => set({ pitch })} />
      <ParamRow label="Level" value={d.level} min={0} max={1} onChange={(level) => set({ level })} />
      <ParamRow label="Tune" value={d.tune} min={-100} max={100} step={1} onChange={(tune) => set({ tune })} />
    </ModuleShell>
  )
}
