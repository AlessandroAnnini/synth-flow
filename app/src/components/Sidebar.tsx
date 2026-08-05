import type { ModuleType } from '@/types'

const modules: { type: ModuleType; label: string }[] = [
  { type: 'vco', label: 'VCO' },
  { type: 'vcf', label: 'VCF' },
  { type: 'vca', label: 'VCA' },
  { type: 'env', label: 'ENV' },
]

export function Sidebar() {
  return (
    <aside className="flex w-40 shrink-0 flex-col gap-2 border-r border-zinc-800 bg-zinc-950 p-3">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        Modules
      </div>
      {modules.map((m) => (
        <div
          key={m.type}
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData('application/synth-module', m.type)
            e.dataTransfer.effectAllowed = 'move'
          }}
          className="cursor-grab rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 active:cursor-grabbing"
        >
          {m.label}
        </div>
      ))}
    </aside>
  )
}
