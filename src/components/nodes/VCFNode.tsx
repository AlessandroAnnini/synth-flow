import { memo, useEffect, useRef } from 'react'
import { type NodeProps } from '@xyflow/react'
import { AppSelect } from '@/components/AppSelect'
import { ModuleShell, ParamRow } from '@/components/nodes/moduleShell'
import { Button } from '@/components/ui/button'
import {
  drawFrequencyPlotMulti,
  LABEL_MIN_H,
  LABEL_MIN_W,
} from '@/components/viz/FrequencyPlot'
import type { VcfCurveModel } from '@/lib/audioEngine'
import {
  RESPONSE_BIN_COUNT,
  blendDryWetDb,
  computeFilterMagnitudeDb,
  fillDryMagnitudeDb,
} from '@/lib/filterResponse'
import { cssThemeVar } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { useSynthStore } from '@/stores/synthStore'
import type { FilterType, SynthNode, VcfData } from '@/types'

const types: FilterType[] = [
  'lowpass',
  'highpass',
  'bandpass',
  'notch',
  'allpass',
]

const DRY = '#71717a'
const MIXED = '#22d3ee'

type Props = NodeProps<SynthNode> & {
  getVcfCurveModel?: (nodeId: string) => VcfCurveModel | null
}

export const VCFNode = memo(function VCFNode({
  id,
  data,
  selected,
  getVcfCurveModel,
}: Props) {
  const updateNodeData = useSynthStore((s) => s.updateNodeData)
  const d = data as VcfData
  const set = (patch: Partial<VcfData>) => updateNodeData(id, patch)
  const showResponse = Boolean(d.showResponse)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const modelRef = useRef(getVcfCurveModel)
  modelRef.current = getVcfCurveModel
  const wetBuf = useRef(new Float32Array(RESPONSE_BIN_COUNT))
  const dryBuf = useRef(new Float32Array(RESPONSE_BIN_COUNT))
  const mixBuf = useRef(new Float32Array(RESPONSE_BIN_COUNT))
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

      const live = modelRef.current?.(id)
      const cur = dataRef.current
      const model: VcfCurveModel = live ?? {
        filterType: cur.filterType,
        cutoff: cur.cutoff,
        resonance: cur.resonance,
        mix: cur.mix,
        modulated: false,
      }

      computeFilterMagnitudeDb(
        {
          filterType: model.filterType,
          cutoff: model.cutoff,
          resonance: model.resonance,
        },
        wetBuf.current,
      )
      fillDryMagnitudeDb(dryBuf.current)
      blendDryWetDb(wetBuf.current, model.mix, mixBuf.current)

      const showLabels = cssW >= LABEL_MIN_W && cssH >= LABEL_MIN_H
      drawFrequencyPlotMulti(ctx, cssW, cssH, {
        dbMin: -30,
        dbMax: 18,
        freqScale: 'log',
        showLabels,
        series: [
          { magnitudesDb: dryBuf.current, color: DRY, lineWidth: 1 },
          {
            magnitudesDb: wetBuf.current,
            color: cssThemeVar('--brand', '#34d399'),
            lineWidth: 1.5,
          },
          { magnitudesDb: mixBuf.current, color: MIXED, lineWidth: 1.75 },
        ],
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
  }, [id, showResponse])

  return (
    <ModuleShell
      title="VCF"
      moduleType="vcf"
      selected={selected}
      ports={{ audioIn: true, audioOut: true, modIns: ['cutoff'] }}
      headerAction={
        <Button
          type="button"
          size="xs"
          variant="ghost"
          className={
            showResponse
              ? 'nodrag h-5 px-1.5 text-[10px] uppercase tracking-wider text-brand'
              : 'nodrag h-5 px-1.5 text-[10px] uppercase tracking-wider text-muted-foreground hover:text-brand'
          }
          aria-pressed={showResponse}
          title="Frequency response (dry / wet / mix)"
          onClick={() => set({ showResponse: !showResponse })}
        >
          Curve
        </Button>
      }
    >
      <label className="flex flex-col gap-1">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Type</span>
        <AppSelect
          inNode
          value={d.filterType}
          onValueChange={(v) => set({ filterType: v as FilterType })}
          options={types.map((t) => ({ value: t, label: t }))}
          aria-label="Filter type"
        />
      </label>
      <ParamRow
        label="Cutoff"
        nodeId={id}
        param="cutoff"
        value={d.cutoff}
        min={20}
        max={12000}
        step={1}
        onChange={(cutoff) => set({ cutoff })}
      />
      <ParamRow
        label="Res"
        nodeId={id}
        param="resonance"
        value={d.resonance}
        min={0.1}
        max={20}
        onChange={(resonance) => set({ resonance })}
      />
      <ParamRow
        label="Mix"
        nodeId={id}
        param="mix"
        value={d.mix}
        min={0}
        max={1}
        onChange={(mix) => set({ mix })}
      />
      {showResponse ? (
        <div className="flex flex-col gap-1">
          <canvas
            ref={canvasRef}
            className={cn(
              'nodrag nopan block h-[88px] w-full rounded border border-border bg-background',
            )}
            aria-label="Filter frequency response"
          />
          <p className="flex gap-2 text-[9px] uppercase tracking-wider text-muted-foreground">
            <span className="text-muted-foreground">Dry</span>
            <span className="text-brand">Wet</span>
            <span className="text-cyan-400">Mix</span>
          </p>
        </div>
      ) : null}
    </ModuleShell>
  )
})
