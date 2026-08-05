import { useEffect } from 'react'
import { AudioWaveform, Globe } from 'lucide-react'
import { GitHubIcon } from '@/components/GitHubIcon'
import { PatchCanvas } from '@/components/PatchCanvas'
import { Sidebar } from '@/components/Sidebar'
import { ThemeSelect } from '@/components/ThemeSelect'
import { Transport } from '@/components/Transport'
import { useAudioEngine } from '@/hooks/useAudioEngine'
import { usePerformanceInput } from '@/hooks/usePerformanceInput'
import { isTypingTarget } from '@/lib/computerKeyboard'
import {
  APP_VERSION,
  APP_VERSION_LABEL,
  AUTHOR_NAME,
  AUTHOR_URL,
  GITHUB_REPO_URL,
  HEADER_ICON_LINK_CLASS,
} from '@/lib/appVersion'
import { DEMO_PATCHES } from '@/lib/demoPatches'
import { downloadPatch, parsePatch } from '@/lib/patchIo'
import { createStarterPatch } from '@/lib/starterPatch'
import { useMidiMapStore } from '@/stores/midiMapStore'
import { useSynthStore } from '@/stores/synthStore'

function App() {
  const {
    ready,
    playing,
    togglePlay,
    triggerEnvelope,
    triggerAllEnvelopes,
    ensureAudio,
    noteOn,
    noteOff,
    allNotesOff,
    setParam,
    getSpectrum,
    getSampleRate,
    getVcfCurveModel,
  } = useAudioEngine()
  const {
    enableMidi,
    midiStatus,
    midiDevice,
    octave,
    inputs,
    keyboardPortId,
    controlPortId,
    setKeyboardPortId,
    setControlPortId,
    learning,
    clearAllBindings,
    bindingCount,
  } = usePerformanceInput({
    ensureAudio,
    noteOn,
    noteOff,
    allNotesOff,
    setParam,
  })
  const loadPatch = useSynthStore((s) => s.loadPatch)

  // Seed starter only after persist rehydration - never overwrite a saved patch.
  useEffect(() => {
    const seedIfEmpty = () => {
      if (useSynthStore.getState().nodes.length > 0) return
      const patch = createStarterPatch()
      useSynthStore.getState().loadPatch(patch.nodes, patch.edges)
    }
    // Subscribe first to avoid missing hydration that finishes between check and listen
    const unsub = useSynthStore.persist.onFinishHydration(seedIfEmpty)
    if (useSynthStore.persist.hasHydrated()) seedIfEmpty()
    return unsub
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return
      if (e.code === 'KeyP' && !e.repeat) {
        e.preventDefault()
        void togglePlay()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [togglePlay])

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background text-foreground">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
        <div className="flex items-center gap-2.5">
          <AudioWaveform className="size-5 text-brand" aria-hidden />
          <h1 className="text-sm font-semibold tracking-tight">Synth Flow</h1>
          <span
            className="translate-y-px rounded-sm border border-brand/35 bg-brand/10 px-1.5 py-px font-mono text-[10px] font-medium leading-none tracking-wide text-brand"
            title={`Version ${APP_VERSION}`}
          >
            v{APP_VERSION_LABEL}
          </span>
        </div>
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <span className="hidden text-xs text-muted-foreground sm:inline">
            {ready ? 'Audio ready' : 'Audio idle'} · A–J keys · MIDI Learn on sliders
          </span>
          <div className="flex items-center gap-1.5">
            <a
              href={AUTHOR_URL}
              target="_blank"
              rel="noopener noreferrer"
              title={AUTHOR_NAME}
              aria-label={`${AUTHOR_NAME} website`}
              className={HEADER_ICON_LINK_CLASS}
            >
              <Globe className="size-3.5" strokeWidth={2} aria-hidden />
            </a>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="GitHub repository"
              aria-label="Synth Flow on GitHub"
              className={HEADER_ICON_LINK_CLASS}
            >
              <GitHubIcon className="size-3.5" />
            </a>
          </div>
          <ThemeSelect />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="flex min-h-0 flex-1">
          <PatchCanvas
            onTriggerEnv={(id) => void triggerEnvelope(id)}
            getSpectrum={getSpectrum}
            getSampleRate={getSampleRate}
            getVcfCurveModel={getVcfCurveModel}
          />
        </main>
      </div>

      <Transport
        playing={playing}
        ready={ready}
        onToggle={() => void togglePlay()}
        onTrigger={() => void triggerAllEnvelopes()}
        onEnableMidi={() => void enableMidi()}
        midiStatus={midiStatus}
        midiDevice={midiDevice}
        octave={octave}
        inputs={inputs}
        keyboardPortId={keyboardPortId}
        controlPortId={controlPortId}
        onKeyboardPort={setKeyboardPortId}
        onControlPort={setControlPortId}
        learning={learning}
        bindingCount={bindingCount}
        onClearAllBindings={clearAllBindings}
        onExport={() => {
          const { nodes, edges } = useSynthStore.getState()
          const midi = useMidiMapStore.getState()
          downloadPatch(nodes, edges, {
            bindings: midi.bindings,
            keyboardPortId: midi.keyboardPortId,
            controlPortId: midi.controlPortId,
          })
        }}
        onImport={(file) => {
          void file.text().then((raw) => {
            try {
              const patch = parsePatch(raw)
              loadPatch(patch.nodes, patch.edges)
              useMidiMapStore.getState().replaceMidiMap(patch.midi)
            } catch {
              window.alert('Could not import patch JSON')
            }
          })
        }}
        onLoadDemo={(demoId) => {
          const demo = DEMO_PATCHES.find((d) => d.id === demoId)
          if (!demo) return
          const { nodes, edges } = demo.create()
          loadPatch(nodes, edges)
        }}
      />
    </div>
  )
}

export default App
