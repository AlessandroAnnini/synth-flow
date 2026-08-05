import { memo, useEffect, useRef } from 'react'
import { NodeResizer, type NodeProps } from '@xyflow/react'
import { AppSelect } from '@/components/AppSelect'
import { ModuleShell } from '@/components/nodes/moduleShell'
import { Button } from '@/components/ui/button'
import {
  drawFrequencyPlot,
  LABEL_MIN_H,
  LABEL_MIN_W,
} from '@/components/viz/FrequencyPlot'
import {
  RESPONSE_BIN_COUNT,
  RESPONSE_SAMPLE_RATE,
  resampleSpectrumToDb,
} from '@/lib/filterResponse'
import { cn } from '@/lib/utils'
import { useSynthStore } from '@/stores/synthStore'
import type { ScopeData, ScopeFftSize, SynthNode } from '@/types'

type Props = NodeProps<SynthNode> & {
  getSpectrum?: (nodeId: string) => Float32Array | null
  getSampleRate?: () => number
}

const FFT_SIZES: ScopeFftSize[] = [128, 256, 512, 1024]
const DB_FLOOR = -150
/** Per-frame blend toward floor (~250ms to settle at 45fps). */
const IDLE_DECAY = 0.22

function decaySpectrumTowardFloor(buf: Float32Array, floor: number, k: number): boolean {
  let falling = false
  for (let i = 0; i < buf.length; i++) {
    const v = buf[i]!
    if (v <= floor + 0.4) {
      buf[i] = floor
      continue
    }
    buf[i] = v + (floor - v) * k
    falling = true
  }
  return falling
}

export const ScopeNode = memo(function ScopeNode({
  id,
  data,
  selected,
  width,
  height,
  getSpectrum,
  getSampleRate,
}: Props) {
  const updateNodeData = useSynthStore((s) => s.updateNodeData)
  const d = data as ScopeData
  const fftSize = d.fftSize ?? 256
  const freeze = Boolean(d.freeze)
  const freqScale = d.freqScale ?? 'log'
  // Use node size (not canvas) so live/idle hint text can't toggle axis gutters.
  const showAxisLabels =
    (width ?? 0) >= LABEL_MIN_W && (height ?? 0) >= LABEL_MIN_H + 72

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hintRef = useRef<HTMLParagraphElement>(null)
  const logDbRef = useRef<Float32Array | null>(null)
  if (!logDbRef.current) {
    logDbRef.current = new Float32Array(RESPONSE_BIN_COUNT).fill(DB_FLOOR)
  }
  const frozenRef = useRef<Float32Array | null>(null)
  const getSpectrumRef = useRef(getSpectrum)
  const getSampleRateRef = useRef(getSampleRate)
  const freezeRef = useRef(freeze)
  const scaleRef = useRef(freqScale)
  const labelsRef = useRef(showAxisLabels)
  getSpectrumRef.current = getSpectrum
  getSampleRateRef.current = getSampleRate
  freezeRef.current = freeze
  scaleRef.current = freqScale
  labelsRef.current = showAxisLabels

  useEffect(() => {
    const canvas = canvasRef.current
    const buf = logDbRef.current
    if (!canvas || !buf) return
    let raf = 0
    let last = 0
    const targetMs = 1000 / 45

    const tick = (now: number) => {
      if (document.hidden) {
        raf = 0
        return
      }
      raf = requestAnimationFrame(tick)
      if (now - last < targetMs) return
      last = now

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const dpr = window.devicePixelRatio || 1
      const cssW = canvas.clientWidth || 240
      const cssH = canvas.clientHeight || 100
      const tw = Math.max(1, Math.floor(cssW * dpr))
      const th = Math.max(1, Math.floor(cssH * dpr))
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw
        canvas.height = th
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const spectrum = getSpectrumRef.current?.(id) ?? null
      let decaying = false
      if (freezeRef.current && frozenRef.current) {
        buf.set(frozenRef.current)
      } else if (spectrum) {
        const sr = getSampleRateRef.current?.() ?? RESPONSE_SAMPLE_RATE
        resampleSpectrumToDb(spectrum, sr, scaleRef.current, buf)
        // Capture once when Freeze engages
        if (freezeRef.current) {
          frozenRef.current = new Float32Array(buf)
        }
      } else {
        decaying = decaySpectrumTowardFloor(buf, DB_FLOOR, IDLE_DECAY)
      }

      // Keep hint row mounted (opacity only) so live/idle doesn't reflow the node.
      if (hintRef.current) {
        const frozen = Boolean(freezeRef.current && frozenRef.current)
        hintRef.current.textContent = frozen
          ? 'Frozen'
          : spectrum !== null
            ? 'Live'
            : 'Idle · play a note or Trig'
        hintRef.current.style.opacity =
          frozen || spectrum !== null || decaying ? '0.55' : '1'
      }

      drawFrequencyPlot(ctx, cssW, cssH, buf, 'spectrum', DB_FLOOR, 0, {
        freqScale: scaleRef.current,
        showLabels: labelsRef.current,
      })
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
  }, [id])

  useEffect(() => {
    if (!freeze) frozenRef.current = null
  }, [freeze])

  return (
    <div className="relative h-full min-h-[200px] w-full min-w-[220px] overflow-hidden">
      <NodeResizer
        minWidth={220}
        minHeight={200}
        isVisible={selected}
        lineClassName="!border-brand/40"
        handleClassName="!h-2.5 !w-2.5 !bg-brand !border-brand"
      />
      <ModuleShell
        title="SCOPE"
        moduleType="scope"
        selected={selected}
        ports={{ audioIn: true, audioOut: true }}
        className="flex h-full min-h-[200px] w-full flex-col overflow-hidden"
      >
        <div className="nodrag flex shrink-0 flex-wrap items-center gap-1">
          <label className="flex items-center gap-1 text-[10px] text-muted-foreground">
            FFT
            <AppSelect
              inNode
              value={String(fftSize)}
              onValueChange={(v) =>
                updateNodeData(id, {
                  fftSize: Number(v) as ScopeFftSize,
                })
              }
              options={FFT_SIZES.map((n) => ({
                value: String(n),
                label: String(n),
              }))}
              aria-label="FFT size"
              triggerClassName="w-auto min-w-[4.5rem]"
            />
          </label>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            className={
              freeze
                ? 'h-5 px-1.5 text-[10px] uppercase tracking-wider text-amber-400'
                : 'h-5 px-1.5 text-[10px] uppercase tracking-wider text-muted-foreground'
            }
            aria-pressed={freeze}
            title="Freeze spectrum"
            onClick={() => updateNodeData(id, { freeze: !freeze })}
          >
            Freeze
          </Button>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            className="h-5 px-1.5 text-[10px] uppercase tracking-wider text-muted-foreground"
            title="Frequency axis scale"
            onClick={() =>
              updateNodeData(id, {
                freqScale: freqScale === 'log' ? 'lin' : 'log',
              })
            }
          >
            {freqScale === 'log' ? 'Log' : 'Lin'}
          </Button>
        </div>
        <canvas
          ref={canvasRef}
          className={cn(
            'nodrag nopan h-full min-h-0 w-full flex-1 rounded border border-border bg-background',
          )}
          aria-label="FFT spectrum"
        />
        <p
          ref={hintRef}
          className="h-4 shrink-0 truncate text-[10px] leading-4 tracking-wide text-muted-foreground"
        >
          Idle · play a note or Trig
        </p>
      </ModuleShell>
    </div>
  )
})
