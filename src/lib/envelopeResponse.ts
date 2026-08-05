/** DAHDSR params for theoretical envelope shape (matches EnvData). */
export type EnvCurveParams = {
  delay: number
  attack: number
  hold: number
  decay: number
  sustain: number
  release: number
}

export type EnvKeypoint = { t: number; y: number }

/**
 * Piecewise-linear DAHDSR contour for plotting.
 * Sustain is a level; a short visual plateau is inserted so the shape reads clearly.
 */
export function envelopeKeypoints(p: EnvCurveParams): EnvKeypoint[] {
  const delay = Math.max(0, p.delay)
  const attack = Math.max(0.001, p.attack)
  const hold = Math.max(0, p.hold)
  const decay = Math.max(0.001, p.decay)
  const sustain = Math.min(1, Math.max(0, p.sustain))
  const release = Math.max(0.001, p.release)
  const sustainTime = Math.max(0.12, (attack + decay + release) * 0.25)

  let t = 0
  const pts: EnvKeypoint[] = [{ t: 0, y: 0 }]

  if (delay > 0) {
    t += delay
    pts.push({ t, y: 0 })
  }
  t += attack
  pts.push({ t, y: 1 })
  if (hold > 0) {
    t += hold
    pts.push({ t, y: 1 })
  }
  t += decay
  pts.push({ t, y: sustain })
  t += sustainTime
  pts.push({ t, y: sustain })
  t += release
  pts.push({ t, y: 0 })
  return pts
}

export function formatEnvSeconds(s: number): string {
  if (s < 0.01) return `${Math.round(s * 1000)}ms`
  if (s < 1) return `${s.toFixed(2)}s`
  if (s < 10) return `${s.toFixed(1)}s`
  return `${Math.round(s)}s`
}
