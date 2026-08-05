import { memo, useEffect, useRef } from 'react'
import { type NodeProps } from '@xyflow/react'
import { ModuleShell, ParamRow } from '@/components/nodes/moduleShell'
import { Button } from '@/components/ui/button'
import {
  drawEnvelopeCurve,
  ENV_LABEL_MIN_H,
  ENV_LABEL_MIN_W,
} from '@/components/viz/EnvelopePlot'
import { envelopeKeypoints } from '@/lib/envelopeResponse'
import { cn } from '@/lib/utils'
import { useSynthStore } from '@/stores/synthStore'
import type { EnvData, SynthNode } from '@/types'

type Props = NodeProps<SynthNode> & {
  onTrigger?: (id: string) => void
}

export const ENVNode = memo(function ENVNode({
  id,
  data,
  selected,
  onTrigger,
}: Props) {
  const updateNodeData = useSynthStore((s) => s.updateNodeData)
  const d = data as EnvData
  const set = (patch: Partial<EnvData>) => updateNodeData(id, patch)
  const showResponse = Boolean(d.showResponse)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dataRef = useRef(d)
  dataRef.current = d

  useEffect(() => {
    if (!showResponse) return
    const canvas = canvasRef.current
    if (!canvas) return
    let raf = 0
    let last = 0

    const tick = (now: number) => {
      if (document.hidden) {
        raf = 0
        return
      }
      raf = requestAnimationFrame(tick)
      if (now - last < 1000 / 30) return
      last = now

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const dpr = window.devicePixelRatio || 1
      const cssW = canvas.clientWidth || 220
      const cssH = canvas.clientHeight || 88
      const tw = Math.max(1, Math.floor(cssW * dpr))
      const th = Math.max(1, Math.floor(cssH * dpr))
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw
        canvas.height = th
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const cur = dataRef.current
      const pts = envelopeKeypoints({
        delay: cur.delay,
        attack: cur.attack,
        hold: cur.hold,
        decay: cur.decay,
        sustain: cur.sustain,
        release: cur.release,
      })
      const showLabels = cssW >= ENV_LABEL_MIN_W && cssH >= ENV_LABEL_MIN_H
      drawEnvelopeCurve(ctx, cssW, cssH, pts, { showLabels })
    }

    const onVisibility = () => {
      if (!document.hidden && raf === 0) {
        last = 0
        raf = requestAnimationFrame(tick)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    raf = requestAnimationFrame(tick)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      if (raf !== 0) cancelAnimationFrame(raf)
    }
  }, [showResponse])

  return (
    <ModuleShell
      title="ENV"
      moduleType="env"
      selected={selected}
      ports={{ controlOut: true }}
      headerAction={
        <Button
          type="button"
          size="xs"
          variant="ghost"
          className={
            showResponse
              ? 'nodrag h-5 px-1.5 text-[10px] uppercase tracking-wider text-amber-400 hover:text-amber-300'
              : 'nodrag h-5 px-1.5 text-[10px] uppercase tracking-wider text-muted-foreground hover:text-amber-400'
          }
          aria-pressed={showResponse}
          title="Envelope contour (DAHDSR)"
          onClick={() => set({ showResponse: !showResponse })}
        >
          Curve
        </Button>
      }
    >
      <ParamRow
        label="Delay"
        nodeId={id}
        param="delay"
        value={d.delay}
        min={0}
        max={2}
        onChange={(delay) => set({ delay })}
      />
      <ParamRow
        label="Attack"
        nodeId={id}
        param="attack"
        value={d.attack}
        min={0.001}
        max={2}
        onChange={(attack) => set({ attack })}
      />
      <ParamRow
        label="Hold"
        nodeId={id}
        param="hold"
        value={d.hold}
        min={0}
        max={2}
        onChange={(hold) => set({ hold })}
      />
      <ParamRow
        label="Decay"
        nodeId={id}
        param="decay"
        value={d.decay}
        min={0.001}
        max={2}
        onChange={(decay) => set({ decay })}
      />
      <ParamRow
        label="Sustain"
        nodeId={id}
        param="sustain"
        value={d.sustain}
        min={0}
        max={1}
        onChange={(sustain) => set({ sustain })}
      />
      <ParamRow
        label="Release"
        nodeId={id}
        param="release"
        value={d.release}
        min={0.001}
        max={3}
        onChange={(release) => set({ release })}
      />
      {showResponse ? (
        <canvas
          ref={canvasRef}
          className={cn(
            'nodrag nopan block h-[88px] w-full rounded border border-border bg-background',
          )}
          aria-label="Envelope contour"
        />
      ) : null}
      <Button
        type="button"
        size="xs"
        variant="secondary"
        className="nodrag"
        onClick={() => onTrigger?.(id)}
      >
        Trigger
      </Button>
    </ModuleShell>
  )
})
