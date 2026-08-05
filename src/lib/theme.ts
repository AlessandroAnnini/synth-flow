export type ThemePreference = 'light' | 'dark' | 'synthwave' | 'system'
export type ResolvedTheme = 'light' | 'dark' | 'synthwave'

export const THEME_STORAGE_KEY = 'synth-theme'

export const THEME_PREFERENCES: {
  id: ThemePreference
  label: string
}[] = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'synthwave', label: 'Synthwave' },
]

const PREFERENCES = new Set<string>(THEME_PREFERENCES.map((t) => t.id))
const RESOLVED = new Set<string>(['light', 'dark', 'synthwave'])

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && PREFERENCES.has(value)
}

export function isResolvedTheme(value: unknown): value is ResolvedTheme {
  return typeof value === 'string' && RESOLVED.has(value)
}

export function systemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  )
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference === 'system') {
    return systemPrefersDark() ? 'dark' : 'light'
  }
  return preference
}

/** Apply resolved theme on <html> so portals inherit tokens. */
export function applyResolvedTheme(resolved: ResolvedTheme): void {
  if (!isResolvedTheme(resolved)) return
  const root = document.documentElement
  root.dataset.theme = resolved
  // Native form controls / scrollbars follow the surface luminance
  root.style.colorScheme = resolved === 'light' ? 'light' : 'dark'
}

/** Read zustand-persist payload written under THEME_STORAGE_KEY. */
export function readStoredPreference(): ThemePreference {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY)
    if (!raw) return 'system'
    const parsed = JSON.parse(raw) as {
      state?: { preference?: unknown }
    }
    if (isThemePreference(parsed.state?.preference)) {
      return parsed.state.preference
    }
  } catch {
    /* ignore */
  }
  return 'system'
}

/** CSS custom property from <html>, with fallback (canvas / SVG). */
export function cssThemeVar(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim()
  return value || fallback
}
