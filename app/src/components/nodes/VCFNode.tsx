import { type NodeProps } from '@xyflow/react'
import { ModuleShell, ParamRow } from '@/components/nodes/moduleShell'
import { useSynthStore } from '@/stores/synthStore'
import type { FilterType, SynthNode, VcfData } from '@/types'

const types: FilterType[] = ['lowpass', 'highpass', 'bandpass']

export function VCFNode({ id, data, selected }: NodeProps<SynthNode>) {
  const updateNodeData = useSynthStore((s) => s.updateNodeData)
  const d = data as VcfData
  const set = (patch: Partial<VcfData>) => updateNodeData(id, patch)

  return (
    <ModuleShell title="VCF" selected={selected} showModHandles>
      <label className="flex flex-col gap-1">
        <span className="text-[10px] uppercase tracking-wider text-zinc-500">Type</span>
        <select
          className="rounded border border-zinc-700 bg-zinc-950 px-1 py-0.5"
          value={d.filterType}
          onChange={(e) => set({ filterType: e.target.value as FilterType })}
        >
          {types.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <ParamRow label="Cutoff" value={d.cutoff} min={20} max={12000} step={1} onChange={(cutoff) => set({ cutoff })} />
      <ParamRow label="Res" value={d.resonance} min={0.1} max={20} onChange={(resonance) => set({ resonance })} />
      <ParamRow label="Mix" value={d.mix} min={0} max={1} onChange={(mix) => set({ mix })} />
    </ModuleShell>
  )
}
