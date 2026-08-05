/** ~18ms — short enough to track knobs, long enough to kill CC zipper noise. */
export const PARAM_SMOOTH_SEC = 0.018

export type UpdateOpts = {
  /** When true, continuous AudioParams use a short ramp instead of a hard set. */
  smooth?: boolean
}

/** Tone Signal/Param — value unit types vary (number | Frequency | …). */
type Rampable = {
  value: unknown
  overridden?: boolean
  rampTo?: (value: number, rampTime: number) => unknown
}

/**
 * Set a Tone Signal/Param. With `smooth`, uses rampTo (falls back to .value).
 * `floor` clamps before apply (cutoff/freq must stay > 0 for some curves).
 */
export function setAudioParam(
  param: Rampable,
  value: number,
  opts?: { smooth?: boolean; floor?: number },
): void {
  const v = opts?.floor !== undefined ? Math.max(opts.floor, value) : value
  param.overridden = false
  if (opts?.smooth && typeof param.rampTo === 'function') {
    try {
      param.rampTo(v, PARAM_SMOOTH_SEC)
      return
    } catch {
      /* e.g. invalid ramp — hard set */
    }
  }
  param.value = v
}
