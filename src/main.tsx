import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { subscribeSystemTheme } from '@/stores/themeStore'
import './index.css'
import App from './App.tsx'

// FOUC script + persist onRehydrateStorage own the initial paint.
// Only subscribe here so OS changes update when preference is "system".
subscribeSystemTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
