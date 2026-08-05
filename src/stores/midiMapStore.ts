import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import {
  MIDI_MAP_STORAGE_KEY,
  PARAM_RANGES,
  bindingKey,
  findBindingKeyForTarget,
  scaleCcToParam,
  upsertBinding,
  type LearnableParam,
  type MidiBindingTarget,
} from '@/lib/midiCcMap'

export type ResolvedCc = {
  nodeId: string
  param: LearnableParam
  scaled: number
}

export type MidiMapState = {
  /** True while a Web MIDI session is open (drives Learn UI visibility). */
  sessionActive: boolean
  keyboardPortId: string | null
  controlPortId: string | null
  bindings: Record<string, MidiBindingTarget>
  learning: MidiBindingTarget | null
  setSessionActive: (active: boolean) => void
  setKeyboardPortId: (id: string | null) => void
  setControlPortId: (id: string | null) => void
  startLearn: (nodeId: string, param: LearnableParam) => void
  cancelLearn: () => void
  clearBinding: (nodeId: string, param: LearnableParam) => void
  clearAllBindings: () => void
  /** Replace bindings + port roles (patch import). */
  replaceMidiMap: (snapshot: {
    bindings: Record<string, MidiBindingTarget>
    keyboardPortId: string | null
    controlPortId: string | null
  }) => void
  /** Bind next CC while learning; returns true if a bind happened. */
  learnFromCc: (portId: string, channel: number, cc: number) => boolean
  /** Resolve a CC to a scaled param target (no store / audio side effects). */
  resolveCc: (
    portId: string,
    channel: number,
    cc: number,
    value: number,
  ) => ResolvedCc | null
}

export const useMidiMapStore = create<MidiMapState>()(
  persist(
    (set, get) => ({
      sessionActive: false,
      keyboardPortId: null,
      controlPortId: null,
      bindings: {},
      learning: null,

      setSessionActive: (active) =>
        set(active ? { sessionActive: true } : { sessionActive: false, learning: null }),
      setKeyboardPortId: (id) => set({ keyboardPortId: id }),
      setControlPortId: (id) => set({ controlPortId: id }),

      startLearn: (nodeId, param) => {
        if (!get().sessionActive) return
        set({ learning: { nodeId, param } })
      },
      cancelLearn: () => set({ learning: null }),

      clearBinding: (nodeId, param) => {
        const key = findBindingKeyForTarget(get().bindings, { nodeId, param })
        if (!key) return
        const { [key]: _, ...rest } = get().bindings
        set({ bindings: rest })
      },

      clearAllBindings: () => set({ bindings: {}, learning: null }),

      replaceMidiMap: (snapshot) =>
        set({
          bindings: { ...snapshot.bindings },
          keyboardPortId: snapshot.keyboardPortId,
          controlPortId: snapshot.controlPortId,
          learning: null,
        }),

      learnFromCc: (portId, channel, cc) => {
        const learning = get().learning
        if (!learning) return false
        const key = bindingKey(portId, channel, cc)
        set({
          bindings: upsertBinding(get().bindings, key, learning),
          learning: null,
        })
        return true
      },

      resolveCc: (portId, channel, cc, value) => {
        const key = bindingKey(portId, channel, cc)
        const target = get().bindings[key]
        if (!target) return null
        const range = PARAM_RANGES[target.param]
        if (!range) return null
        return {
          nodeId: target.nodeId,
          param: target.param,
          scaled: scaleCcToParam(value, range),
        }
      },
    }),
    {
      name: MIDI_MAP_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        keyboardPortId: s.keyboardPortId,
        controlPortId: s.controlPortId,
        bindings: s.bindings,
      }),
    },
  ),
)
