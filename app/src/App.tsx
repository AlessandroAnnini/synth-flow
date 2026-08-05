import { useEffect } from 'react'
import { AudioWaveform } from 'lucide-react'
import { PatchCanvas } from '@/components/PatchCanvas'
import { Sidebar } from '@/components/Sidebar'
import { Transport } from '@/components/Transport'
import { useAudioEngine } from '@/hooks/useAudioEngine'
import { createStarterPatch } from '@/lib/starterPatch'
import { useSynthStore } from '@/stores/synthStore'

function App() {
  const { ready, playing, togglePlay, triggerEnvelope } = useAudioEngine()

  useEffect(() => {
    const state = useSynthStore.getState()
    if (state.nodes.length === 0) {
      const patch = createStarterPatch()
      useSynthStore.setState({ nodes: patch.nodes, edges: patch.edges })
    }
  }, [])

  return (
    <div className="dark flex min-h-[100dvh] flex-col bg-zinc-950 text-zinc-100">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-800 px-4">
        <div className="flex items-center gap-2">
          <AudioWaveform className="size-5 text-emerald-400" aria-hidden />
          <h1 className="text-sm font-semibold tracking-tight">Synth Flow</h1>
        </div>
        <span className="text-xs text-zinc-500">
          {ready ? 'Audio ready' : 'Audio idle'}
        </span>
      </header>

      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="flex min-h-0 flex-1">
          <PatchCanvas onTriggerEnv={(id) => void triggerEnvelope(id)} />
        </main>
      </div>

      <Transport playing={playing} ready={ready} onToggle={() => void togglePlay()} />
    </div>
  )
}

export default App
