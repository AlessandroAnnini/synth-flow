import type { ReactNode } from 'react'
import { Handle, Position } from '@xyflow/react'
import { Cable } from 'lucide-react'
import { ModuleIcon } from '@/components/nodes/moduleIcons'
import {
  LEARNABLE_BY_MODULE,
  findBindingKeyForTarget,
  parseBindingKey,
  type LearnableParam,
} from '@/lib/midiCcMap'
import { cn } from '@/lib/utils'
import { useMidiMapStore } from '@/stores/midiMapStore'
import { useSynthStore } from '@/stores/synthStore'
import type { MixHandle, ModHandle, ModuleType } from '@/types'

export type ModulePorts = {
  audioIn?: boolean
  /** Named audio inputs (MIX); replaces single audioIn when set. */
  audioChannels?: { id: MixHandle; top: string; title: string }[]
  audioOut?: boolean
  /** CV input (ATT). */
  controlIn?: boolean
  controlOut?: boolean
  modIns?: ModHandle[]
}

const MOD_STYLE: Record<ModHandle, { top: string; className: string; title: string }> = {
  cutoff: { top: '40%', className: '!bg-amber-400', title: 'cutoff' },
  amplitude: { top: '70%', className: '!bg-sky-400', title: 'amplitude' },
  frequency: { top: '40%', className: '!bg-violet-400', title: 'frequency' },
}

type Props = {
  title: string
  moduleType: ModuleType
  selected?: boolean
  children: ReactNode
  ports?: ModulePorts
  /** Optional control aligned with the module title (e.g. VCF Curve toggle). */
  headerAction?: ReactNode
  className?: string
}

export function ModuleShell({
  title,
  moduleType,
  selected,
  children,
  ports = { audioIn: true, audioOut: true },
  headerAction,
  className,
}: Props) {
  return (
    <div
      className={cn(
        'min-w-[180px] rounded-lg border bg-card px-3 py-2 text-card-foreground shadow-md',
        selected ? 'border-brand' : 'border-border',
        className,
      )}
    >
      {ports.audioChannels?.map((ch) => (
        <Handle
          key={ch.id}
          id={ch.id}
          type="target"
          position={Position.Left}
          style={{ top: ch.top }}
          className="!bg-brand"
          title={ch.title}
        />
      ))}
      {!ports.audioChannels?.length && ports.audioIn ? (
        <Handle
          id="audio"
          type="target"
          position={Position.Left}
          style={{ top: ports.modIns?.length ? '18%' : '50%' }}
          className="!bg-brand"
          title="audio in"
        />
      ) : null}
      {ports.controlIn ? (
        <Handle
          id="cv"
          type="target"
          position={Position.Left}
          style={{ top: '50%' }}
          className="!bg-amber-400"
          title="cv in"
        />
      ) : null}
      {ports.modIns?.map((id) => {
        const style = MOD_STYLE[id]
        return (
          <Handle
            key={id}
            id={id}
            type="target"
            position={Position.Left}
            style={{ top: style.top }}
            className={style.className}
            title={style.title}
          />
        )
      })}
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <ModuleIcon type={moduleType} />
          <span className="text-xs font-semibold tracking-wide text-muted-foreground">
            {title}
          </span>
        </div>
        {headerAction}
      </div>
      <div className="nodrag flex min-h-0 flex-1 flex-col gap-2 text-xs">{children}</div>
      {ports.audioOut ? (
        <Handle
          id="audio"
          type="source"
          position={Position.Right}
          className="!bg-brand"
          title="audio out"
        />
      ) : null}
      {ports.controlOut ? (
        <Handle
          id="cv"
          type="source"
          position={Position.Right}
          className="!bg-amber-400"
          title="cv out"
        />
      ) : null}
    </div>
  )
}

export function ParamRow({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
  nodeId,
  param,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  nodeId?: string
  param?: LearnableParam
}) {
  const sessionActive = useMidiMapStore((s) => s.sessionActive)
  const learning = useMidiMapStore((s) => s.learning)
  const bindings = useMidiMapStore((s) => s.bindings)
  const startLearn = useMidiMapStore((s) => s.startLearn)
  const cancelLearn = useMidiMapStore((s) => s.cancelLearn)
  const clearBinding = useMidiMapStore((s) => s.clearBinding)
  const moduleType = useSynthStore((s) =>
    nodeId
      ? (s.nodes.find((n) => n.id === nodeId)?.type as ModuleType | undefined)
      : undefined,
  )

  const learnable = Boolean(
    nodeId &&
      param &&
      moduleType &&
      LEARNABLE_BY_MODULE[moduleType]?.includes(param),
  )
  const canLearn = Boolean(sessionActive && learnable)
  const isLearning =
    canLearn &&
    learning?.nodeId === nodeId &&
    learning?.param === param
  const bindKey =
    canLearn && nodeId && param
      ? findBindingKeyForTarget(bindings, { nodeId, param })
      : null
  const parsed = bindKey ? parseBindingKey(bindKey) : null

  return (
    <label className="flex flex-col gap-1">
      <span className="flex h-3 items-center justify-between gap-1 text-[10px] uppercase leading-none tracking-wider text-muted-foreground">
        <span className="truncate">{label}</span>
        {learnable ? (
          <span className="inline-flex size-3 shrink-0 items-center justify-center">
            {canLearn ? (
              <button
                type="button"
                className={cn(
                  'nodrag inline-flex size-3 items-center justify-center rounded-sm border transition-colors',
                  isLearning
                    ? 'animate-pulse border-amber-400 bg-amber-400/20 text-amber-300'
                    : bindKey
                      ? 'border-brand/50 bg-brand/10 text-brand'
                      : 'border-border text-muted-foreground hover:border-muted-foreground hover:text-foreground',
                )}
                title={
                  isLearning
                    ? 'Move a MIDI knob (Esc to cancel)'
                    : bindKey && parsed
                      ? `Mapped CC ${parsed.cc} — click to clear`
                      : 'MIDI Learn'
                }
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  if (!nodeId || !param) return
                  if (isLearning) {
                    cancelLearn()
                    return
                  }
                  if (bindKey) {
                    clearBinding(nodeId, param)
                    return
                  }
                  startLearn(nodeId, param)
                }}
              >
                <Cable className="size-2" />
              </button>
            ) : null}
          </span>
        ) : null}
      </span>
      <input
        type="range"
        className="w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}
