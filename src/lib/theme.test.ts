import { describe, expect, it, vi, afterEach } from 'vitest'
import {
  applyResolvedTheme,
  isThemePreference,
  readStoredPreference,
  resolveTheme,
  THEME_STORAGE_KEY,
} from '@/lib/theme'

describe('theme', () => {
  const originalMatchMedia = window.matchMedia

  afterEach(() => {
    window.matchMedia = originalMatchMedia
    document.documentElement.removeAttribute('data-theme')
    document.documentElement.style.colorScheme = ''
    localStorage.removeItem(THEME_STORAGE_KEY)
  })

  it('resolves explicit preferences as-is', () => {
    expect(resolveTheme('light')).toBe('light')
    expect(resolveTheme('dark')).toBe('dark')
    expect(resolveTheme('synthwave')).toBe('synthwave')
  })

  it('resolves system from prefers-color-scheme', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('dark'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia
    expect(resolveTheme('system')).toBe('dark')

    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia
    expect(resolveTheme('system')).toBe('light')
  })

  it('applyResolvedTheme sets data-theme and color-scheme', () => {
    applyResolvedTheme('synthwave')
    expect(document.documentElement.dataset.theme).toBe('synthwave')
    expect(document.documentElement.style.colorScheme).toBe('dark')

    applyResolvedTheme('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.style.colorScheme).toBe('light')
  })

  it('isThemePreference whitelists known values', () => {
    expect(isThemePreference('synthwave')).toBe(true)
    expect(isThemePreference('neon')).toBe(false)
    expect(isThemePreference(null)).toBe(false)
  })

  it('readStoredPreference parses zustand persist payload', () => {
    localStorage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({ state: { preference: 'synthwave' }, version: 0 }),
    )
    expect(readStoredPreference()).toBe('synthwave')
  })

  it('readStoredPreference falls back on corrupt preference', () => {
    localStorage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({ state: { preference: 'neon' }, version: 0 }),
    )
    expect(readStoredPreference()).toBe('system')
  })
})
