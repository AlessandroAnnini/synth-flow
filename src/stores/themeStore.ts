import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  THEME_STORAGE_KEY,
  applyResolvedTheme,
  isThemePreference,
  resolveTheme,
  type ThemePreference,
} from '@/lib/theme'

type ThemeState = {
  preference: ThemePreference
  setPreference: (preference: ThemePreference) => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      preference: 'system',
      setPreference: (preference) => {
        if (!isThemePreference(preference)) return
        set({ preference })
        applyResolvedTheme(resolveTheme(preference))
      },
    }),
    {
      name: THEME_STORAGE_KEY,
      partialize: (s) => ({ preference: s.preference }),
      merge: (persisted, current) => {
        const raw = persisted as { preference?: unknown } | undefined
        const preference = isThemePreference(raw?.preference)
          ? raw.preference
          : current.preference
        return { ...current, preference }
      },
      onRehydrateStorage: () => (state) => {
        if (!state) return
        const preference = isThemePreference(state.preference)
          ? state.preference
          : 'system'
        if (preference !== state.preference) {
          state.preference = preference
        }
        applyResolvedTheme(resolveTheme(preference))
      },
    },
  ),
)

/** Keep system theme in sync with OS changes. */
export function subscribeSystemTheme(): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return () => undefined
  }
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  const onChange = () => {
    const pref = useThemeStore.getState().preference
    if (pref === 'system') applyResolvedTheme(resolveTheme('system'))
  }
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}
