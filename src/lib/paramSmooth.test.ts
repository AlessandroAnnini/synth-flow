import { describe, expect, it, vi } from 'vitest'
import { PARAM_SMOOTH_SEC, setAudioParam } from '@/lib/paramSmooth'

describe('setAudioParam', () => {
  it('hard-sets .value when not smooth', () => {
    const param = { value: 0, rampTo: vi.fn() }
    setAudioParam(param, 0.5)
    expect(param.value).toBe(0.5)
    expect(param.rampTo).not.toHaveBeenCalled()
  })

  it('uses rampTo when smooth', () => {
    const param = { value: 0, rampTo: vi.fn() }
    setAudioParam(param, 0.8, { smooth: true })
    expect(param.rampTo).toHaveBeenCalledWith(0.8, PARAM_SMOOTH_SEC)
  })

  it('applies floor before ramp', () => {
    const param = { value: 0, rampTo: vi.fn() }
    setAudioParam(param, -10, { smooth: true, floor: 20 })
    expect(param.rampTo).toHaveBeenCalledWith(20, PARAM_SMOOTH_SEC)
  })

  it('falls back to .value if rampTo throws', () => {
    const param = {
      value: 0,
      rampTo: vi.fn(() => {
        throw new Error('bad')
      }),
    }
    setAudioParam(param, 1, { smooth: true })
    expect(param.value).toBe(1)
  })
})
