import { beforeEach, describe, expect, it } from 'vitest'
import { useMidiMapStore } from '@/stores/midiMapStore'
import { useSynthStore } from '@/stores/synthStore'

describe('midiMapStore', () => {
  beforeEach(() => {
    localStorage.clear()
    useMidiMapStore.setState({
      sessionActive: true,
      keyboardPortId: null,
      controlPortId: null,
      bindings: {},
      learning: null,
    })
    useSynthStore.setState({ nodes: [], edges: [] })
  })

  it('learns a CC then resolveCc returns scaled target', () => {
    const id = useSynthStore.getState().addNode('vcf', { x: 0, y: 0 })
    useMidiMapStore.getState().startLearn(id, 'cutoff')
    expect(useMidiMapStore.getState().learning).toEqual({
      nodeId: id,
      param: 'cutoff',
    })

    const bound = useMidiMapStore.getState().learnFromCc('port-1', 0, 74)
    expect(bound).toBe(true)
    expect(useMidiMapStore.getState().learning).toBeNull()
    expect(useMidiMapStore.getState().bindings['port-1|0|74']).toEqual({
      nodeId: id,
      param: 'cutoff',
    })

    const resolved = useMidiMapStore.getState().resolveCc('port-1', 0, 74, 127)
    expect(resolved).toEqual({ nodeId: id, param: 'cutoff', scaled: 12000 })
  })

  it('cancelLearn clears armed target', () => {
    useMidiMapStore.getState().startLearn('n1', 'gain')
    useMidiMapStore.getState().cancelLearn()
    expect(useMidiMapStore.getState().learning).toBeNull()
  })

  it('clearAllBindings wipes every mapping', () => {
    useMidiMapStore.setState({
      bindings: {
        'p|0|1': { nodeId: 'a', param: 'gain' },
        'p|0|2': { nodeId: 'b', param: 'cutoff' },
      },
    })
    useMidiMapStore.getState().clearAllBindings()
    expect(useMidiMapStore.getState().bindings).toEqual({})
  })

  it('replaceMidiMap restores bindings and ports', () => {
    useMidiMapStore.getState().replaceMidiMap({
      bindings: { 'p|0|7': { nodeId: 'vca1', param: 'gain' } },
      keyboardPortId: 'keys',
      controlPortId: 'knobs',
    })
    const s = useMidiMapStore.getState()
    expect(s.bindings).toEqual({ 'p|0|7': { nodeId: 'vca1', param: 'gain' } })
    expect(s.keyboardPortId).toBe('keys')
    expect(s.controlPortId).toBe('knobs')
    expect(s.learning).toBeNull()
  })
})

