import {
  formatEnvSeconds,
  type EnvKeypoint,
} from '@/lib/envelopeResponse'
import { cssThemeVar } from '@/lib/theme'

const GRID = '#3f3f46'
const GRID_MAJOR = '#52525b'
const CURVE = '#fbbf24'
const FILL = 'rgba(251, 191, 36, 0.16)'
const LABEL = '#a1a1aa'

export const ENV_LABEL_MIN_W = 200
export const ENV_LABEL_MIN_H = 72

function drawEnvelopePlot(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  keypoints: EnvKeypoint[],
  showLabels: boolean,
): void {
  if (keypoints.length < 2) return

  const padL = showLabels ? 28 : 0
  const padB = showLabels ? 18 : 0
  const padT = 4
  const padR = 4
  const plotX = padL
  const plotY = padT
  const plotW = Math.max(1, w - padL - padR)
  const plotH = Math.max(1, h - padT - padB)
  const tMax = keypoints[keypoints.length - 1]!.t || 1

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = cssThemeVar('--card', '#18181b')
  ctx.fillRect(0, 0, w, h)

  const toX = (t: number) => plotX + (t / tMax) * plotW
  const toY = (y: number) => plotY + (1 - Math.min(1, Math.max(0, y))) * plotH

  // Grid: 0 / 0.5 / 1 level, and a few time marks
  ctx.strokeStyle = GRID
  ctx.lineWidth = 1
  for (const y of [0, 0.5, 1]) {
    const gy = Math.round(toY(y)) + 0.5
    ctx.beginPath()
    ctx.moveTo(plotX, gy)
    ctx.lineTo(plotX + plotW, gy)
    ctx.stroke()
  }
  ctx.strokeStyle = GRID_MAJOR
  for (let i = 1; i < 4; i++) {
    const gx = Math.round(plotX + (i / 4) * plotW) + 0.5
    ctx.beginPath()
    ctx.moveTo(gx, plotY)
    ctx.lineTo(gx, plotY + plotH)
    ctx.stroke()
  }

  // Fill under curve
  ctx.beginPath()
  ctx.moveTo(toX(keypoints[0]!.t), toY(0))
  for (const p of keypoints) {
    ctx.lineTo(toX(p.t), toY(p.y))
  }
  ctx.lineTo(toX(tMax), toY(0))
  ctx.closePath()
  ctx.fillStyle = FILL
  ctx.fill()

  // Stroke
  ctx.beginPath()
  keypoints.forEach((p, i) => {
    const x = toX(p.t)
    const y = toY(p.y)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.strokeStyle = CURVE
  ctx.lineWidth = 1.75
  ctx.lineJoin = 'round'
  ctx.stroke()

  if (!showLabels) return

  ctx.fillStyle = LABEL
  ctx.font = '9px ui-sans-serif, system-ui, sans-serif'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  ctx.fillText('1', plotX - 4, toY(1))
  ctx.fillText('0', plotX - 4, toY(0))

  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillText('0', plotX, plotY + plotH + 3)
  ctx.textAlign = 'right'
  ctx.fillText(formatEnvSeconds(tMax), plotX + plotW, plotY + plotH + 3)
}

export function drawEnvelopeCurve(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  keypoints: EnvKeypoint[],
  opts?: { showLabels?: boolean },
): void {
  drawEnvelopePlot(ctx, w, h, keypoints, opts?.showLabels ?? false)
}
