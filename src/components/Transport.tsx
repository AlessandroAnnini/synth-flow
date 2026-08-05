import { useRef, useState } from 'react'
import {
  Cable,
  Download,
  Keyboard,
  Pause,
  Play,
  Upload,
  Usb,
  Zap,
} from 'lucide-react'
import { AppSelect } from '@/components/AppSelect'
import { DEMO_PATCHES } from '@/lib/demoPatches'
import { cn } from '@/lib/utils'
import type { MidiPortInfo } from '@/lib/webMidi'
import type { MidiBindingTarget } from '@/lib/midiCcMap'

type Props = {
  playing: boolean
  ready: boolean
  onToggle: () => void
  onTrigger: () => void
  onExport: () => void
  onImport: (file: File) => void
  onLoadDemo: (demoId: string) => void
  onEnableMidi: () => void
  midiStatus: 'unsupported' | 'off' | 'on' | 'error'
  midiDevice: string | null
  octave: number
  inputs: MidiPortInfo[]
  keyboardPortId: string | null
  controlPortId: string | null
  onKeyboardPort: (id: string | null) => void
  onControlPort: (id: string | null) => void
  learning: MidiBindingTarget | null
  bindingCount: number
  onClearAllBindings: () => void
}

const barBtn =
  'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/60'

const barSelectTrigger =
  'h-8 max-w-[9rem] w-auto min-w-[7rem] text-foreground'

export function Transport({
  playing,
  ready,
  onToggle,
  onTrigger,
  onExport,
  onImport,
  onLoadDemo,
  onEnableMidi,
  midiStatus,
  midiDevice,
  octave,
  inputs,
  keyboardPortId,
  controlPortId,
  onKeyboardPort,
  onControlPort,
  learning,
  bindingCount,
  onClearAllBindings,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [demoEpoch, setDemoEpoch] = useState(0)
  const octaveLabel = `C${Math.floor(octave / 12) - 1}`
  const portOptions = [
    { value: '__any__', label: 'Any / unset' },
    ...inputs.map((i) => ({ value: i.id, label: i.name })),
  ]

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-10 flex justify-center px-4">
      <div
        className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl border border-border/80 bg-card/95 p-1.5 shadow-xl backdrop-blur-sm"
        role="toolbar"
        aria-label="Transport"
      >
        <button
          type="button"
          onClick={onToggle}
          className={cn(
            barBtn,
            playing
              ? 'bg-foreground text-background hover:opacity-90'
              : 'bg-brand text-brand-foreground hover:opacity-90',
          )}
        >
          {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
          {playing ? 'Stop' : 'Play'}
        </button>
        <button
          type="button"
          onClick={onTrigger}
          title="One-shot envelope trigger"
          className={cn(barBtn, 'bg-secondary text-secondary-foreground hover:bg-muted')}
        >
          <Zap className="size-3.5 text-amber-400" />
          Trig
        </button>
        <div className="mx-1 h-5 w-px bg-border" aria-hidden />

        <button
          type="button"
          onClick={onEnableMidi}
          disabled={midiStatus === 'unsupported'}
          title={
            midiStatus === 'unsupported'
              ? 'Web MIDI not available in this browser'
              : 'Enable USB MIDI (permission prompt)'
          }
          className={cn(
            barBtn,
            midiStatus === 'on'
              ? 'bg-brand/20 text-brand hover:bg-brand/30'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            midiStatus === 'unsupported' && 'cursor-not-allowed opacity-40',
          )}
        >
          <Usb className="size-3.5" />
          {midiStatus === 'on' ? 'MIDI' : 'Enable MIDI'}
        </button>

        {midiStatus === 'on' ? (
          <>
            {inputs.length > 0 ? (
              <>
                <label className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  Keys
                  <AppSelect
                    value={keyboardPortId ?? '__any__'}
                    onValueChange={(v) =>
                      onKeyboardPort(v === '__any__' ? null : v)
                    }
                    options={portOptions}
                    title="MIDI keyboard port"
                    aria-label="MIDI keyboard port"
                    triggerClassName={barSelectTrigger}
                  />
                </label>
                <label className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  Knobs
                  <AppSelect
                    value={controlPortId ?? '__any__'}
                    onValueChange={(v) =>
                      onControlPort(v === '__any__' ? null : v)
                    }
                    options={portOptions}
                    title="MIDI control surface port"
                    aria-label="MIDI control surface port"
                    triggerClassName={barSelectTrigger}
                  />
                </label>
              </>
            ) : null}
            <button
              type="button"
              onClick={onClearAllBindings}
              disabled={bindingCount === 0}
              title="Clear all MIDI Learn mappings"
              className={cn(
                barBtn,
                'text-muted-foreground hover:bg-muted hover:text-foreground',
                bindingCount === 0 && 'cursor-not-allowed opacity-40',
              )}
            >
              <Cable className="size-3.5" />
              Clear MIDI
              {bindingCount > 0 ? ` (${bindingCount})` : ''}
            </button>
          </>
        ) : null}

        <div className="mx-1 h-5 w-px bg-border" aria-hidden />

        <AppSelect
          resetKey={demoEpoch}
          value=""
          placeholder="Demos…"
          title="Load a teaching demo patch (replaces the canvas)"
          aria-label="Demo patches"
          triggerClassName={barSelectTrigger}
          options={DEMO_PATCHES.map((d) => ({
            value: d.id,
            label: d.label,
            title: d.description,
          }))}
          onValueChange={(id) => {
            onLoadDemo(id)
            setDemoEpoch((n) => n + 1)
          }}
        />

        <button
          type="button"
          onClick={onExport}
          title="Export patch JSON"
          className={cn(barBtn, 'size-8 px-0 text-muted-foreground hover:bg-muted hover:text-foreground')}
        >
          <Download className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          title="Import patch JSON"
          className={cn(barBtn, 'size-8 px-0 text-muted-foreground hover:bg-muted hover:text-foreground')}
        >
          <Upload className="size-3.5" />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onImport(file)
            e.target.value = ''
          }}
        />

        <span
          className="flex items-center gap-1.5 px-2 text-[11px] text-muted-foreground"
          title="A–J piano · Z/X octave · cable icon on sliders = MIDI Learn"
        >
          <Keyboard className="size-3.5" />
          {octaveLabel}
          {midiStatus === 'on' && midiDevice ? ` · ${midiDevice}` : ''}
          {midiStatus === 'error' ? ' · MIDI error' : ''}
          {learning ? (
            <span className="text-amber-400">
              {' '}
              · Learning {learning.param}…
            </span>
          ) : null}
          {' · '}
          {ready ? (playing ? 'Playing' : 'Ready') : 'Idle'}
        </span>
      </div>
    </div>
  )
}
