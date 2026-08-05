import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  mergePendingParams,
  pendingParamUiCount,
  resetParamUiCoalesce,
  scheduleParamUiUpdate,
} from '@/lib/paramUiCoalesce'
import type { SynthNodeData } from '@/types'

describe('paramUiCoalesce', () => {
  beforeEach(() => {
    resetParamUiCoalesce()
    vi.stubGlobal(
      'requestAnimationFrame',
      (cb: FrameRequestCallback) => {
        return window.setTimeout(() => cb(performance.now()), 16) as unknown as number
      },
    )
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
      clearTimeout(id)
    })
    vi.useFakeTimers()
  })

  afterEach(() => {
    resetParamUiCoalesce()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('last value wins and flushes once per frame', () => {
    const flush = vi.fn()
    scheduleParamUiUpdate('n1', { cutoff: 100 }, flush)
    scheduleParamUiUpdate('n1', { cutoff: 500 }, flush)
    scheduleParamUiUpdate('n1', { cutoff: 900 }, flush)
    expect(pendingParamUiCount()).toBe(1)
    expect(flush).not.toHaveBeenCalled()

    vi.advanceTimersByTime(16)
    expect(flush).toHaveBeenCalledTimes(1)
    expect(flush).toHaveBeenCalledWith('n1', { cutoff: 900 })
    expect(pendingParamUiCount()).toBe(0)
  })

  it('mergePendingParams overlays in-flight patches', () => {
    scheduleParamUiUpdate('n1', { cutoff: 440 }, vi.fn())
    const base = {
      moduleType: 'vcf',
      filterType: 'lowpass',
      cutoff: 1200,
      resonance: 1,
      mix: 1,
    } as SynthNodeData
    expect(mergePendingParams('n1', base)).toMatchObject({ cutoff: 440 })
  })
})
