import { createJSONStorage } from 'zustand/middleware'

const DEFAULT_DEBOUNCE_MS = 1000

type PendingWrite = { name: string; value: string }

/** Storage proxy that debounces setItem writes. */
export function createDebouncedStorage(
  getStorage: () => Storage,
  debounceMs = DEFAULT_DEBOUNCE_MS,
): Storage {
  let timer: ReturnType<typeof setTimeout> | null = null
  let pending: PendingWrite | null = null

  const flush = () => {
    timer = null
    if (!pending) return
    const { name, value } = pending
    pending = null
    getStorage().setItem(name, value)
  }

  // Tab close / background: don't lose the last ~1s of edits
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush()
    })
  }

  return {
    get length() {
      return getStorage().length
    },
    clear() {
      if (timer !== null) clearTimeout(timer)
      timer = null
      pending = null
      getStorage().clear()
    },
    getItem(key) {
      return getStorage().getItem(key)
    },
    key(index) {
      return getStorage().key(index)
    },
    removeItem(key) {
      if (timer !== null) clearTimeout(timer)
      timer = null
      pending = null
      getStorage().removeItem(key)
    },
    setItem(key, value) {
      pending = { name: key, value }
      if (timer !== null) clearTimeout(timer)
      timer = setTimeout(flush, debounceMs)
    },
  }
}

/** Zustand persist storage: JSON + debounced localStorage writes. */
export function createDebouncedJSONStorage(
  getStorage: () => Storage,
  debounceMs = DEFAULT_DEBOUNCE_MS,
) {
  return createJSONStorage(() => createDebouncedStorage(getStorage, debounceMs))
}
