import { Pause, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Props = {
  playing: boolean
  ready: boolean
  onToggle: () => void
}

export function Transport({ playing, ready, onToggle }: Props) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-10 flex justify-center">
      <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900/95 px-3 py-2 shadow-lg">
        <Button type="button" size="sm" onClick={onToggle} className="gap-1.5">
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          {playing ? 'Stop' : 'Play'}
        </Button>
        <span className="px-2 text-xs text-zinc-500">
          {ready ? (playing ? 'Playing' : 'Ready') : 'Click Play to start audio'}
        </span>
      </div>
    </div>
  )
}
