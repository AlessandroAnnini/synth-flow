import { Monitor, Moon, Sun, Waves } from 'lucide-react'
import { THEME_PREFERENCES, type ThemePreference } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { useThemeStore } from '@/stores/themeStore'

const ICONS: Record<ThemePreference, typeof Sun> = {
  system: Monitor,
  light: Sun,
  dark: Moon,
  synthwave: Waves,
}

export function ThemeSelect() {
  const preference = useThemeStore((s) => s.preference)
  const setPreference = useThemeStore((s) => s.setPreference)

  return (
    <div
      className="inline-flex items-center rounded-md border border-border bg-card p-0.5"
      role="group"
      aria-label="Color theme"
    >
      {THEME_PREFERENCES.map((t) => {
        const Icon = ICONS[t.id]
        const active = preference === t.id
        return (
          <button
            key={t.id}
            type="button"
            title={t.label}
            aria-label={t.label}
            aria-pressed={active}
            onClick={() => setPreference(t.id)}
            className={cn(
              'inline-flex size-7 items-center justify-center rounded-sm transition-colors',
              active
                ? 'bg-brand text-brand-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            <Icon className="size-3.5" strokeWidth={2} aria-hidden />
          </button>
        )
      })}
    </div>
  )
}
