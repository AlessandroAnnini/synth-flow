import {
  FREQ_MAX_HZ,
  FREQ_MIN_HZ,
  formatHz,
  type FreqScale,
} from '@/lib/filterResponse'
import { cssThemeVar } from '@/lib/theme'

export type FrequencyPlotVariant = 'curve' | 'spectrum'

export type PlotSeries = {
  magnitudesDb: Float32Array
  color: string
  fill?: string
  lineWidth?: number
}

export type DrawPlotOptions = {
  series: PlotSeries[]
  dbMin: number
  dbMax: number
  freqScale?: FreqScale
  showLabels?: boolean
}

const GRID = '#3f3f46'
const GRID_MAJOR = '#52525b'
const ZERO = '#71717a'
const LABEL = '#a1a1aa'
const CURVE_FALLBACK = '#34d399'
const SPECTRUM_STROKE = '#22d3ee'
const SPECTRUM_FILL = 'rgba(34, 211, 238, 0.18)'

/** Log-scale ticks (evenly spaced in log space). */
export const AXIS_HZ_LOG = [0, 50, 100, 200, 500, 1000, 10000, 20000] as const
/** Linear-scale ticks (evenly spaced in Hz). */
export const AXIS_HZ_LIN = [0, 5000, 10000, 15000, 20000] as const

/** Show axis labels when the plot is large enough. */
export const LABEL_MIN_W = 200
export const LABEL_MIN_H = 72

function axisHzFor(scale: FreqScale): readonly number[] {
  return scale === 'lin' ? AXIS_HZ_LIN : AXIS_HZ_LOG
}

function isMajorHz(hz: number, scale: FreqScale): boolean {
  if (scale === 'lin') return hz === 10000 || hz === 20000
  return hz === 100 || hz === 1000 || hz === 10000 || hz === 20000
}

function dbToY(db: number, h: number, dbMin: number, dbMax: number): number {
  const t = (db - dbMin) / (dbMax - dbMin)
  return h - Math.min(1, Math.max(0, t)) * h
}

function hzToX(hz: number, w: number, scale: FreqScale): number {
  if (hz <= 0) return 0
  if (scale === 'lin') {
    const t = hz / FREQ_MAX_HZ
    return Math.min(1, Math.max(0, t)) * w
  }
  const logMin = Math.log10(FREQ_MIN_HZ)
  const logMax = Math.log10(FREQ_MAX_HZ)
  const t = (Math.log10(hz) - logMin) / (logMax - logMin)
  return Math.min(1, Math.max(0, t)) * w
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  plotX: number,
  plotY: number,
  plotW: number,
  plotH: number,
  dbMin: number,
  dbMax: number,
  scale: FreqScale,
  showLabels: boolean,
): void {
  const axisHz = axisHzFor(scale)
  ctx.save()
  ctx.beginPath()
  ctx.rect(plotX, plotY, plotW, plotH)
  ctx.clip()

  ctx.lineWidth = 1
  for (const hz of axisHz) {
    if (hz <= 0) continue
    ctx.strokeStyle = isMajorHz(hz, scale) ? GRID_MAJOR : GRID
    const x = plotX + Math.round(hzToX(hz, plotW, scale)) + 0.5
    ctx.beginPath()
    ctx.moveTo(x, plotY)
    ctx.lineTo(x, plotY + plotH)
    ctx.stroke()
  }

  const dbTicks = dbAxisTicks(dbMin, dbMax)
  ctx.strokeStyle = GRID
  for (const db of dbTicks) {
    const y = plotY + Math.round(dbToY(db, plotH, dbMin, dbMax)) + 0.5
    ctx.beginPath()
    ctx.moveTo(plotX, y)
    ctx.lineTo(plotX + plotW, y)
    ctx.stroke()
  }

  if (dbMin < 0 && dbMax > 0) {
    const y0 = plotY + Math.round(dbToY(0, plotH, dbMin, dbMax)) + 0.5
    ctx.strokeStyle = ZERO
    ctx.beginPath()
    ctx.moveTo(plotX, y0)
    ctx.lineTo(plotX + plotW, y0)
    ctx.stroke()
  }
  ctx.restore()

  if (!showLabels) return

  ctx.fillStyle = LABEL
  ctx.font = '9px ui-sans-serif, system-ui, sans-serif'
  ctx.textBaseline = 'top'
  const last = axisHz.length - 1
  for (let i = 0; i < axisHz.length; i++) {
    const hz = axisHz[i]!
    const x = plotX + hzToX(hz, plotW, scale)
    ctx.textAlign = i === 0 ? 'left' : i === last ? 'right' : 'center'
    ctx.fillText(formatHz(hz), x, plotY + plotH + 3)
  }

  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  for (const db of dbTicks) {
    const y = plotY + dbToY(db, plotH, dbMin, dbMax)
    ctx.fillText(`${Math.round(db)}`, plotX - 4, y)
  }
}

function dbAxisTicks(dbMin: number, dbMax: number): number[] {
  if (dbMax === 0 && dbMin === -150) return [0, -50, -100, -150]
  const ticks: number[] = []
  for (let i = 0; i <= 4; i++) {
    ticks.push(dbMax - (i / 4) * (dbMax - dbMin))
  }
  return ticks
}

function drawSeries(
  ctx: CanvasRenderingContext2D,
  plotX: number,
  plotY: number,
  plotW: number,
  plotH: number,
  series: PlotSeries,
  dbMin: number,
  dbMax: number,
): void {
  const n = series.magnitudesDb.length
  if (n < 2) return

  const path = () => {
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      const x = plotX + (i / (n - 1)) * plotW
      const y = plotY + dbToY(series.magnitudesDb[i]!, plotH, dbMin, dbMax)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
  }

  path()
  if (series.fill) {
    ctx.lineTo(plotX + plotW, plotY + plotH)
    ctx.lineTo(plotX, plotY + plotH)
    ctx.closePath()
    ctx.fillStyle = series.fill
    ctx.fill()
    path()
  }
  ctx.strokeStyle = series.color
  ctx.lineWidth = series.lineWidth ?? 1.5
  ctx.lineJoin = 'round'
  ctx.stroke()
}

/** Draw one or more magnitude series (CSS pixel size). */
export function drawFrequencyPlot(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  magnitudesDb: Float32Array,
  variant: FrequencyPlotVariant,
  dbMin: number,
  dbMax: number,
  opts?: Partial<DrawPlotOptions>,
): void {
  const series: PlotSeries[] =
    opts?.series ??
    (variant === 'spectrum'
      ? [
          {
            magnitudesDb,
            color: SPECTRUM_STROKE,
            fill: SPECTRUM_FILL,
            lineWidth: 1.5,
          },
        ]
      : [
          {
            magnitudesDb,
            color: cssThemeVar('--brand', CURVE_FALLBACK),
            lineWidth: 1.75,
          },
        ])

  drawFrequencyPlotMulti(ctx, w, h, {
    series,
    dbMin,
    dbMax,
    freqScale: opts?.freqScale ?? 'log',
    showLabels: opts?.showLabels ?? false,
  })
}

export function drawFrequencyPlotMulti(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  options: DrawPlotOptions,
): void {
  const { series, dbMin, dbMax, freqScale = 'log', showLabels = false } = options
  // Reserve label gutters whenever labels are on so the plot box doesn't jump.
  const padL = showLabels ? 32 : 0
  const padB = showLabels ? 20 : 0
  const padT = 2
  const padR = 4
  const plotX = padL
  const plotY = padT
  const plotW = Math.max(1, w - padL - padR)
  const plotH = Math.max(1, h - padT - padB)

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = cssThemeVar('--card', '#18181b')
  ctx.fillRect(0, 0, w, h)

  drawGrid(ctx, plotX, plotY, plotW, plotH, dbMin, dbMax, freqScale, showLabels)

  ctx.save()
  ctx.beginPath()
  ctx.rect(plotX, plotY, plotW, plotH)
  ctx.clip()
  for (const s of series) {
    drawSeries(ctx, plotX, plotY, plotW, plotH, s, dbMin, dbMax)
  }
  ctx.restore()
}
