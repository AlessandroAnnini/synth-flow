import { AudioWaveform } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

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
        <Card
          data-testid="patch-canvas"
          className="m-0 flex flex-1 flex-col rounded-none border-0 bg-zinc-900/80 shadow-none"
        >
          <div className="flex flex-1 items-center justify-center border border-dashed border-zinc-700/80 m-3 rounded-lg">
            <p className="max-w-sm px-4 text-center text-sm text-zinc-500">
              Patch canvas placeholder. Modules and cables arrive in later features.
            </p>
          </div>
        </Card>
      </main>
    </div>
  )
}

export default App
