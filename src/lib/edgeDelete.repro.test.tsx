import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '@/App'
import { createStarterPatch } from '@/lib/starterPatch'
import { useSynthStore } from '@/stores/synthStore'

describe('edge delete regression', () => {
  beforeEach(() => {
    localStorage.clear()
    const patch = createStarterPatch()
    useSynthStore.setState({ nodes: patch.nodes, edges: patch.edges })
  })

  afterEach(() => {
    useSynthStore.setState({ nodes: [], edges: [] })
  })

  it('UI survives removing an audio edge', () => {
    render(<App />)
    expect(screen.getByText(/Synth Flow/i)).toBeInTheDocument()
    const edgeId = useSynthStore.getState().edges.find((e) => e.id === 'e-vco-vcf')!.id
    act(() => {
      useSynthStore.getState().onEdgesChange([{ type: 'remove', id: edgeId }])
    })
    expect(screen.getByText(/Synth Flow/i)).toBeInTheDocument()
    expect(useSynthStore.getState().edges.some((e) => e.id === 'e-vco-vcf')).toBe(
      false,
    )
  })

  it('UI survives removing a modulation edge', () => {
    render(<App />)
    act(() => {
      useSynthStore.getState().onEdgesChange([{ type: 'remove', id: 'e-lfo-vcf' }])
    })
    expect(screen.getByText(/Synth Flow/i)).toBeInTheDocument()
    act(() => {
      useSynthStore.getState().onEdgesChange([{ type: 'remove', id: 'e-env-vca' }])
    })
    expect(screen.getByText(/Synth Flow/i)).toBeInTheDocument()
  })
})
