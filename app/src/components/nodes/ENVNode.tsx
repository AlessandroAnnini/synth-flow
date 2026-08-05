import { type NodeProps } from '@xyflow/react'
import { ModuleShell, ParamRow } from '@/components/nodes/moduleShell'
import { Button } from '@/components/ui/button'
import { useSynthStore } from '@/stores/synthStore'
import type { EnvData, SynthNode } from '@/types'

type Props = NodeProps<SynthNode> & {
  onTrigger?: (id: string) => void
}

export function ENVNode({ id, data, selected, onTrigger }: Props) {
  const updateNodeData = useSynthStore((s) => s.updateNodeData)
  const d = data as EnvData
  const set = (patch: Partial<EnvData>) => updateNodeData(id, patch)

  return (
    <ModuleShell title="ENV" selected={selected}>
      <ParamRow label="Attack" value={d.attack} min={0.001} max={2} onChange={(attack) => set({ attack })} />
      <ParamRow label="Decay" value={d.decay} min={0.001} max={2} onChange={(decay) => set({ decay })} />
      <ParamRow label="Sustain" value={d.sustain} min={0} max={1} onChange={(sustain) => set({ sustain })} />
      <ParamRow label="Release" value={d.release} min={0.001} max={3} onChange={(release) => set({ release })} />
      <Button
        type="button"
        size="xs"
        variant="secondary"
        className="nodrag"
        onClick={() => onTrigger?.(id)}
      >
        Trigger
      </Button>
    </ModuleShell>
  )
}
