import { AudioWaveform } from 'lucide-react'
import { PatchCanvas } from '@/components/PatchCanvas'
import { Button } from '@/components/ui/button'

function App() {
  return (
    <div className="dark flex min-h-[100dvh] flex-col bg-zinc-950 text-zinc-100">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-800 px-4">
        <div className="flex items-center gap-2">
          <AudioWaveform className="size-5 text-emerald-400" aria-hidden />
          <h1 className="text-sm font-semibold tracking-tight">Synth Flow</h1>
        </div>
        <Button type="button" variant="secondary" size="sm" disabled>
          Audio idle
        </Button>
      </header>

      <main className="flex min-h-0 flex-1">
        <PatchCanvas />
      </main>
    </div>
  )
}

export default App
