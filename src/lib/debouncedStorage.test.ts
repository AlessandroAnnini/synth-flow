import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDebouncedStorage } from '@/lib/debouncedStorage'

describe('createDebouncedStorage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('coalesces rapid setItem into one write after debounce', () => {
    const storage = createDebouncedStorage(() => localStorage, 1000)
    storage.setItem('k', '{"a":1}')
    storage.setItem('k', '{"a":2}')
    storage.setItem('k', '{"a":3}')
    expect(localStorage.getItem('k')).toBeNull()

    vi.advanceTimersByTime(1000)
    expect(localStorage.getItem('k')).toBe('{"a":3}')
  })
})
