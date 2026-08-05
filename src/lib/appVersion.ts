/**
 * App release version (semver). Keep in sync with package.json.
 */
export const APP_VERSION = '1.0.0' as const

/** Short chrome label (major.minor). */
export const APP_VERSION_LABEL = '1.0' as const

/** Public source repository. */
export const GITHUB_REPO_URL = 'https://github.com/AlessandroAnnini/synth-flow' as const

/** Author site. */
export const AUTHOR_NAME = 'Alessandro Filippo Annini' as const
export const AUTHOR_URL = 'https://alessandroannini.com/' as const

/** Shared chrome for external header icon links. */
export const HEADER_ICON_LINK_CLASS =
  'inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:border-muted-foreground hover:text-brand active:scale-[0.98]' as const
