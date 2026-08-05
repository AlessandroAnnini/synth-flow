import type { ReactNode } from 'react'
import { Handle, Position } from '@xyflow/react'
import { cn } from '@/lib/utils'

type Props = {
  title: string
  selected?: boolean
  children: ReactNode
  showModHandles?: boolean
}

export function ModuleShell({ title, selected, children, showModHandles }: Props) {
  return (
    <div
      className={cn(
        'min-w-[180px] rounded-lg border bg-zinc-900 px-3 py-2 text-zinc-100 shadow-md',
        selected ? 'border-emerald-400' : 'border-zinc-700',
      )}
    >
      <Handle type="target" position={Position.Left} className="!bg-emerald-400" />
      {showModHandles ? (
        <>
          <Handle
            id="cutoff"
            type="target"
            position={Position.Left}
            style={{ top: '35%' }}
            className="!bg-amber-400"
          />
          <Handle
            id="amplitude"
            type="target"
            position={Position.Left}
            style={{ top: '65%' }}
            className="!bg-sky-400"
          />
        </>
      ) : null}
      <div className="mb-2 text-xs font-semibold tracking-wide text-zinc-300">{title}</div>
      <div className="nodrag flex flex-col gap-2 text-xs">{children}</div>
      <Handle type="source" position={Position.Right} className="!bg-emerald-400" />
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
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wider text-zinc-500">
        {label}
      </span>
      <input
        type="range"
        className="w-full accent-emerald-400"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}
