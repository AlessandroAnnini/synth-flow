import { LayoutGrid, Maximize2, ZoomIn, ZoomOut } from 'lucide-react'
import { Panel, useReactFlow } from '@xyflow/react'
import { useSynthStore } from '@/stores/synthStore'

const btn =
  'flex size-8 items-center justify-center border-b border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-brand last:border-b-0'

/** Theme-aware zoom controls - avoids React Flow’s default white chrome. */
export function CanvasControls() {
  const { zoomIn, zoomOut, fitView } = useReactFlow()
  const arrangeNodes = useSynthStore((s) => s.arrangeNodes)

  return (
    <Panel position="bottom-left" className="!m-3">
      <div
        className="flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-lg"
        role="group"
        aria-label="Canvas controls"
      >
        <button
          type="button"
          className={btn}
          title="Zoom in"
          aria-label="Zoom in"
          onClick={() => void zoomIn({ duration: 180 })}
        >
          <ZoomIn className="size-3.5" strokeWidth={2} />
        </button>
        <button
          type="button"
          className={btn}
          title="Zoom out"
          aria-label="Zoom out"
          onClick={() => void zoomOut({ duration: 180 })}
        >
          <ZoomOut className="size-3.5" strokeWidth={2} />
        </button>
        <button
          type="button"
          className={btn}
          title="Fit view"
          aria-label="Fit view"
          onClick={() => void fitView({ padding: 0.2, duration: 200 })}
        >
          <Maximize2 className="size-3.5" strokeWidth={2} />
        </button>
        <button
          type="button"
          className={btn}
          title="Arrange modules"
          aria-label="Arrange modules"
          onClick={() => {
            arrangeNodes()
            // Defer fit until React Flow has applied new positions
            requestAnimationFrame(() => {
              void fitView({ padding: 0.2, duration: 200 })
            })
          }}
        >
          <LayoutGrid className="size-3.5" strokeWidth={2} />
        </button>
      </div>
    </Panel>
  )
}
