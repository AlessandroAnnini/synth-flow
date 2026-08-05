import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { ModuleIcon } from '@/components/nodes/moduleIcons'
import { cn } from '@/lib/utils'
import type { ModuleType } from '@/types'

type ModuleMeta = {
  type: ModuleType
  label: string
  name: string
  description: string
}

type ModuleSection = {
  id: string
  title: string
  modules: ModuleMeta[]
}

const sections: ModuleSection[] = [
  {
    id: 'sources',
    title: 'Sources',
    modules: [
      {
        type: 'vco',
        label: 'VCO',
        name: 'Voltage-Controlled Oscillator',
        description: 'Tone source - waveform, pitch, level, and pan.',
      },
      {
        type: 'noise',
        label: 'NOISE',
        name: 'Noise generator',
        description: 'White, pink, or brown noise for texture and percussion.',
      },
    ],
  },
  {
    id: 'audio',
    title: 'Audio',
    modules: [
      {
        type: 'mix',
        label: 'MIX',
        name: 'Mixer',
        description: 'Blend two audio signals with per-channel and master levels.',
      },
      {
        type: 'vcf',
        label: 'VCF',
        name: 'Voltage-Controlled Filter',
        description: 'Shape tone with cutoff, resonance, and filter type.',
      },
      {
        type: 'vca',
        label: 'VCA',
        name: 'Voltage-Controlled Amplifier',
        description: 'Control loudness; patch ENV here to gate notes.',
      },
      {
        type: 'out',
        label: 'OUT',
        name: 'Output',
        description: 'Master level to speakers. Required to hear the patch.',
      },
    ],
  },
  {
    id: 'modulation',
    title: 'Modulation',
    modules: [
      {
        type: 'env',
        label: 'ENV',
        name: 'Envelope',
        description: 'DAHDSR contour for amp, filter, or other CV targets.',
      },
      {
        type: 'lfo',
        label: 'LFO',
        name: 'Low-Frequency Oscillator',
        description: 'Slow cyclic CV - great for filter sweeps and vibrato.',
      },
      {
        type: 'att',
        label: 'ATT',
        name: 'Attenuverter',
        description: 'Scale or invert CV (−1…+1). Tame hot LFO/ENV amounts.',
      },
    ],
  },
  {
    id: 'utility',
    title: 'Utility',
    modules: [
      {
        type: 'scope',
        label: 'SCOPE',
        name: 'Spectrum scope',
        description: 'Passthrough FFT display - see what the signal looks like.',
      },
    ],
  },
]

const COLLAPSED_KEY = 'synth-modules-collapsed'

type TipState = {
  module: ModuleMeta
  top: number
  left: number
} | null

function ModuleChip({
  m,
  collapsed,
  onTip,
}: {
  m: ModuleMeta
  collapsed: boolean
  onTip: (tip: TipState) => void
}) {
  return (
    <div
      draggable
      aria-label={`${m.name}. ${m.description}`}
      onDragStart={(e) => {
        onTip(null)
        e.dataTransfer.setData('application/synth-module', m.type)
        e.dataTransfer.effectAllowed = 'move'
      }}
      onPointerEnter={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        onTip({
          module: m,
          top: r.top + r.height / 2,
          left: r.right + 8,
        })
      }}
      onPointerLeave={() => onTip(null)}
      className={cn(
        'flex w-full min-w-0 cursor-grab items-center rounded-md border border-border bg-card/80 text-sm text-foreground active:cursor-grabbing',
        'transition-colors hover:border-muted-foreground/60 hover:bg-card',
        collapsed ? 'size-9 justify-center' : 'gap-2 px-3 py-2',
      )}
    >
      <ModuleIcon type={m.type} />
      {!collapsed ? <span className="truncate">{m.label}</span> : null}
    </div>
  )
}

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === '1'
    } catch {
      return false
    }
  })
  const [tip, setTip] = useState<TipState>(null)

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSED_KEY, collapsed ? '1' : '0')
    } catch {
      /* ignore quota / private mode */
    }
  }, [collapsed])

  useEffect(() => {
    if (!tip) return
    const hide = () => setTip(null)
    window.addEventListener('scroll', hide, true)
    return () => window.removeEventListener('scroll', hide, true)
  }, [tip])

  return (
    <aside
      className={cn(
        'flex shrink-0 flex-col overflow-x-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200',
        // Collapsed: w-16 + px-2.5 leaves clear air around size-9 chips (was flush).
        collapsed ? 'w-16 items-center px-2.5 py-3' : 'w-40 p-3',
      )}
    >
      <div
        className={cn(
          'mb-2 flex items-center gap-1',
          collapsed ? 'justify-center' : 'justify-between',
        )}
      >
        {!collapsed ? (
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Modules
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? 'Expand modules' : 'Collapse modules'}
          aria-label={collapsed ? 'Expand modules' : 'Collapse modules'}
          aria-expanded={!collapsed}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:border-muted-foreground hover:text-brand"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-3.5" strokeWidth={2} />
          ) : (
            <PanelLeftClose className="size-3.5" strokeWidth={2} />
          )}
        </button>
      </div>

      <div
        className={cn(
          'flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto',
          collapsed ? 'items-center gap-1' : 'gap-3',
        )}
      >
        {sections.map((section, sectionIndex) => (
          <section
            key={section.id}
            aria-label={section.title}
            className={cn(
              'flex w-full min-w-0 flex-col',
              collapsed ? 'items-center gap-1' : 'gap-1.5',
            )}
          >
            {collapsed ? (
              sectionIndex > 0 ? (
                <div className="my-1 h-px w-6 shrink-0 bg-border" aria-hidden />
              ) : null
            ) : (
              <div className="flex min-w-0 items-center gap-2 px-0.5">
                <span className="shrink-0 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {section.title}
                </span>
                <div className="h-px min-w-0 flex-1 bg-border" aria-hidden />
              </div>
            )}
            <div
              className={cn(
                'flex w-full min-w-0 flex-col',
                collapsed ? 'items-center gap-1' : 'gap-1.5',
              )}
            >
              {section.modules.map((m) => (
                <ModuleChip
                  key={m.type}
                  m={m}
                  collapsed={collapsed}
                  onTip={setTip}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      {tip &&
        createPortal(
          <div
            role="tooltip"
            className="pointer-events-none fixed z-[100] w-48 -translate-y-1/2 rounded-md border border-border bg-popover px-2.5 py-2 text-popover-foreground shadow-lg"
            style={{ top: tip.top, left: tip.left }}
          >
            <div className="text-[11px] font-semibold tracking-wide text-foreground">
              {tip.module.label}
              <span className="font-normal text-muted-foreground">
                {' '}
                · {tip.module.name}
              </span>
            </div>
            <p className="mt-1 text-[10px] leading-snug text-muted-foreground">
              {tip.module.description}
            </p>
          </div>,
          document.body,
        )}
    </aside>
  )
}
