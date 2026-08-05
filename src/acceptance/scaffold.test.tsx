import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import {
  APP_VERSION,
  APP_VERSION_LABEL,
  AUTHOR_URL,
  GITHUB_REPO_URL,
} from '@/lib/appVersion'

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

describe('scaffold-app acceptance', () => {
  it('AC1: app root renders Synth Flow with version mark', () => {
    render(<App />)
    expect(screen.getByText(/Synth Flow/i)).toBeInTheDocument()
    expect(screen.getByTitle(`Version ${APP_VERSION}`)).toHaveTextContent(
      `v${APP_VERSION_LABEL}`,
    )
    const author = screen.getByRole('link', { name: /Alessandro Filippo Annini website/i })
    expect(author).toHaveAttribute('href', AUTHOR_URL)
    const github = screen.getByRole('link', { name: /Synth Flow on GitHub/i })
    expect(github).toHaveAttribute('href', GITHUB_REPO_URL)
    const pkg = JSON.parse(readFileSync(path.join(appRoot, 'package.json'), 'utf8')) as {
      version: string
    }
    expect(pkg.version).toBe(APP_VERSION)
  })

  it('AC2: package.json build script runs tsc -b', () => {
    const pkg = JSON.parse(readFileSync(path.join(appRoot, 'package.json'), 'utf8')) as {
      scripts: Record<string, string>
    }
    expect(pkg.scripts.build).toMatch(/tsc -b/)
    expect(pkg.scripts.test).toMatch(/vitest/)
  })

  it('AC3: package.json lint script is defined', () => {
    const pkg = JSON.parse(readFileSync(path.join(appRoot, 'package.json'), 'utf8')) as {
      scripts: Record<string, string>
    }
    expect(pkg.scripts.lint).toBeTruthy()
  })

  it('AC4: shadcn initialized with button and card', () => {
    expect(existsSync(path.join(appRoot, 'components.json'))).toBe(true)
    expect(existsSync(path.join(appRoot, 'src/components/ui/button.tsx'))).toBe(true)
    expect(existsSync(path.join(appRoot, 'src/components/ui/card.tsx'))).toBe(true)
  })

  it('AC5: shell exposes a patch canvas region', () => {
    render(<App />)
    expect(screen.getByTestId('patch-canvas')).toBeInTheDocument()
  })
})
