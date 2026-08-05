import type { FilterType } from '@/types'

export const RESPONSE_BIN_COUNT = 128
export const FREQ_MIN_HZ = 20
export const FREQ_MAX_HZ = 20000
/** Reference sample rate for theoretical response (matches common Web Audio default). */
export const RESPONSE_SAMPLE_RATE = 44100

export type FreqScale = 'log' | 'lin'

const logFreqs = (() => {
  const freqs = new Float32Array(RESPONSE_BIN_COUNT)
  const logMin = Math.log10(FREQ_MIN_HZ)
  const logMax = Math.log10(FREQ_MAX_HZ)
  for (let i = 0; i < RESPONSE_BIN_COUNT; i++) {
    const t = i / (RESPONSE_BIN_COUNT - 1)
    freqs[i] = 10 ** (logMin + t * (logMax - logMin))
  }
  return freqs
})()

const linFreqs = (() => {
  const freqs = new Float32Array(RESPONSE_BIN_COUNT)
  for (let i = 0; i < RESPONSE_BIN_COUNT; i++) {
    const t = i / (RESPONSE_BIN_COUNT - 1)
    freqs[i] = FREQ_MIN_HZ + t * (FREQ_MAX_HZ - FREQ_MIN_HZ)
  }
  return freqs
})()

const dbBuf = new Float32Array(RESPONSE_BIN_COUNT)
const blendBuf = new Float32Array(RESPONSE_BIN_COUNT)

/** Frequency axis for the given scale (Hz). */
export function getFrequencyAxis(scale: FreqScale = 'log'): Float32Array {
  return scale === 'lin' ? linFreqs : logFreqs
}

export function getLogFrequencyAxis(): Float32Array {
  return logFreqs
}

export type FilterResponseParams = {
  filterType: FilterType
  cutoff: number
  resonance: number
}

type BiquadCoeffs = {
  b0: number
  b1: number
  b2: number
  a0: number
  a1: number
  a2: number
}

/** RBJ Audio EQ Cookbook coefficients (normalized later). */
export function biquadCoeffs(
  type: FilterType,
  cutoffHz: number,
  q: number,
  sampleRate = RESPONSE_SAMPLE_RATE,
): BiquadCoeffs {
  const f0 = Math.min(sampleRate / 2 - 1, Math.max(1, cutoffHz))
  const Q = Math.max(0.001, q)
  const w0 = (2 * Math.PI * f0) / sampleRate
  const cos = Math.cos(w0)
  const sin = Math.sin(w0)
  const alpha = sin / (2 * Q)

  switch (type) {
    case 'lowpass': {
      const b0 = (1 - cos) / 2
      const b1 = 1 - cos
      const b2 = (1 - cos) / 2
      const a0 = 1 + alpha
      const a1 = -2 * cos
      const a2 = 1 - alpha
      return { b0, b1, b2, a0, a1, a2 }
    }
    case 'highpass': {
      const b0 = (1 + cos) / 2
      const b1 = -(1 + cos)
      const b2 = (1 + cos) / 2
      const a0 = 1 + alpha
      const a1 = -2 * cos
      const a2 = 1 - alpha
      return { b0, b1, b2, a0, a1, a2 }
    }
    case 'bandpass': {
      const b0 = sin / 2
      const b1 = 0
      const b2 = -sin / 2
      const a0 = 1 + alpha
      const a1 = -2 * cos
      const a2 = 1 - alpha
      return { b0, b1, b2, a0, a1, a2 }
    }
    case 'notch': {
      const b0 = 1
      const b1 = -2 * cos
      const b2 = 1
      const a0 = 1 + alpha
      const a1 = -2 * cos
      const a2 = 1 - alpha
      return { b0, b1, b2, a0, a1, a2 }
    }
    case 'allpass': {
      const b0 = 1 - alpha
      const b1 = -2 * cos
      const b2 = 1 + alpha
      const a0 = 1 + alpha
      const a1 = -2 * cos
      const a2 = 1 - alpha
      return { b0, b1, b2, a0, a1, a2 }
    }
  }
}

function magnitudeDbAt(c: BiquadCoeffs, freqHz: number, sampleRate: number): number {
  const w = (2 * Math.PI * freqHz) / sampleRate
  const cos1 = Math.cos(w)
  const sin1 = Math.sin(w)
  const cos2 = Math.cos(2 * w)
  const sin2 = Math.sin(2 * w)

  const b0 = c.b0 / c.a0
  const b1 = c.b1 / c.a0
  const b2 = c.b2 / c.a0
  const a1 = c.a1 / c.a0
  const a2 = c.a2 / c.a0

  const nbr = b0 + b1 * cos1 + b2 * cos2
  const nbi = -(b1 * sin1 + b2 * sin2)
  const dbr = 1 + a1 * cos1 + a2 * cos2
  const dbi = -(a1 * sin1 + a2 * sin2)
  const mag2 = (nbr * nbr + nbi * nbi) / (dbr * dbr + dbi * dbi)
  if (!(mag2 > 0) || !Number.isFinite(mag2)) return -100
  return 20 * Math.log10(Math.sqrt(mag2))
}

/**
 * Theoretical wet-path biquad magnitude in dB (RBJ cookbook, one stage / -12 dB/oct).
 * Reuses an internal buffer — copy if you need to keep values across calls.
 */
export function computeFilterMagnitudeDb(
  params: FilterResponseParams,
  out: Float32Array = dbBuf,
  scale: FreqScale = 'log',
): Float32Array {
  const coeffs = biquadCoeffs(params.filterType, params.cutoff, params.resonance)
  const axis = getFrequencyAxis(scale)
  const n = Math.min(out.length, axis.length)
  for (let i = 0; i < n; i++) {
    out[i] = magnitudeDbAt(coeffs, axis[i]!, RESPONSE_SAMPLE_RATE)
  }
  return out
}

/** Flat 0 dB dry path into `out`. */
export function fillDryMagnitudeDb(out: Float32Array = dbBuf): Float32Array {
  out.fill(0)
  return out
}

/**
 * Parallel dry/wet mix in linear gain, then back to dB:
 * H = (1-mix)·1 + mix·Hwet
 */
export function blendDryWetDb(
  wetDb: Float32Array,
  mix: number,
  out: Float32Array = blendBuf,
): Float32Array {
  const m = Math.min(1, Math.max(0, mix))
  const n = Math.min(out.length, wetDb.length)
  for (let i = 0; i < n; i++) {
    const wetLin = 10 ** (wetDb[i]! / 20)
    const combined = (1 - m) * 1 + m * wetLin
    out[i] =
      combined <= 0 || !Number.isFinite(combined) ? -100 : 20 * Math.log10(combined)
  }
  return out
}

function spectrumAtHz(
  spectrum: ArrayLike<number>,
  sampleRate: number,
  hz: number,
): number {
  const nyquist = sampleRate / 2
  const n = spectrum.length
  const bin = Math.min(n - 1, Math.max(0, Math.round((hz / nyquist) * (n - 1))))
  const v = spectrum[bin]!
  return Number.isFinite(v) ? Math.max(-150, Math.min(0, v)) : -150
}

/** Map FFT bins onto log or linear display axis (dB). */
export function resampleSpectrumToDb(
  spectrum: ArrayLike<number>,
  sampleRate: number,
  scale: FreqScale,
  out: Float32Array = new Float32Array(RESPONSE_BIN_COUNT),
): Float32Array {
  const axis = getFrequencyAxis(scale)
  const n = Math.min(out.length, axis.length)
  for (let i = 0; i < n; i++) {
    out[i] = spectrumAtHz(spectrum, sampleRate, axis[i]!)
  }
  return out
}

export function formatHz(hz: number): string {
  if (hz <= 0) return '0'
  if (hz >= 10000) return `${Math.round(hz / 1000)}k`
  if (hz >= 1000) return `${(hz / 1000).toFixed(hz % 1000 === 0 ? 0 : 1)}k`
  return `${Math.round(hz)}`
}

/** Peak bin in a Tone FFT spectrum (dB). Non-finite bins ignored. */
export function spectrumPeakDb(spectrum: ArrayLike<number>): number {
  let peak = -Infinity
  for (let i = 0; i < spectrum.length; i++) {
    const v = spectrum[i]!
    if (Number.isFinite(v) && v > peak) peak = v
  }
  return peak
}

/**
 * True when the FFT is at/near the noise floor (no audible signal).
 * Tone FFT bins are dB; silence often lands around -Infinity…-90.
 */
export function isSpectrumSilent(
  spectrum: ArrayLike<number>,
  thresholdDb = -65,
): boolean {
  return spectrumPeakDb(spectrum) < thresholdDb
}
