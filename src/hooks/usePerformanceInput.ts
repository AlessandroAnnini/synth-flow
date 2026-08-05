import { useCallback, useEffect, useRef, useState } from 'react'
import {
  DEFAULT_OCTAVE_BASE,
  isTypingTarget,
  parseKeyboardNote,
} from '@/lib/computerKeyboard'
import { scheduleParamUiUpdate } from '@/lib/paramUiCoalesce'
import {
  connectMidiInputs,
  midiSupported,
  type MidiPortInfo,
  type MidiSession,
} from '@/lib/webMidi'
import { useMidiMapStore } from '@/stores/midiMapStore'
import { useSynthStore } from '@/stores/synthStore'
import type { SynthNodeData } from '@/types'

type NoteApi = {
  ensureAudio: () => Promise<void>
  noteOn: (midi: number, velocity?: number) => void
  noteOff: (midi: number) => void
  allNotesOff: () => void
  setParam: (nodeId: string, patch: Partial<SynthNodeData>) => void
}

/**
 * Computer keyboard + Web MIDI (keyboard port notes, control port CC / Learn).
 */
export function usePerformanceInput(api: NoteApi) {
  const apiRef = useRef(api)
  apiRef.current = api
  const octaveBase = useRef(DEFAULT_OCTAVE_BASE)
  const midiRef = useRef<MidiSession | null>(null)
  const [midiStatus, setMidiStatus] = useState<
    'unsupported' | 'off' | 'on' | 'error'
  >(midiSupported() ? 'off' : 'unsupported')
  const [inputs, setInputs] = useState<MidiPortInfo[]>([])
  const [octave, setOctave] = useState(DEFAULT_OCTAVE_BASE)

  const keyboardPortId = useMidiMapStore((s) => s.keyboardPortId)
  const controlPortId = useMidiMapStore((s) => s.controlPortId)
  const learning = useMidiMapStore((s) => s.learning)
  const clearAllBindings = useMidiMapStore((s) => s.clearAllBindings)
  const setKeyboardPortId = useMidiMapStore((s) => s.setKeyboardPortId)
  const setControlPortId = useMidiMapStore((s) => s.setControlPortId)
  const setSessionActive = useMidiMapStore((s) => s.setSessionActive)
  const bindingCount = useMidiMapStore((s) => Object.keys(s.bindings).length)

  const syncRoles = useCallback(() => {
    const session = midiRef.current
    if (!session) return
    const { keyboardPortId: kb, controlPortId: ctrl } = useMidiMapStore.getState()
    session.setRoles({ keyboardPortId: kb, controlPortId: ctrl })
  }, [])

  useEffect(() => {
    syncRoles()
  }, [keyboardPortId, controlPortId, syncRoles])

  const enableMidi = useCallback(async () => {
    if (!midiSupported()) {
      setMidiStatus('unsupported')
      return
    }
    try {
      midiRef.current?.disconnect()
      const session = await connectMidiInputs(
        {
          noteOn: (midi, velocity) => {
            void apiRef.current.ensureAudio().then(() => {
              apiRef.current.noteOn(midi, velocity)
            })
          },
          noteOff: (midi) => apiRef.current.noteOff(midi),
          allNotesOff: () => apiRef.current.allNotesOff(),
          controlChange: (msg) => {
            const map = useMidiMapStore.getState()
            const ctrl = map.controlPortId
            const kb = map.keyboardPortId
            // Learn only from control port (or any if roles unset / single device)
            const learnOk =
              !ctrl ||
              msg.portId === ctrl ||
              (ctrl === null && kb === null) ||
              (ctrl === null && msg.portId === kb)
            if (map.learning) {
              if (!learnOk) return
              map.learnFromCc(msg.portId, msg.channel, msg.cc)
              return
            }
            const resolved = map.resolveCc(
              msg.portId,
              msg.channel,
              msg.cc,
              msg.value,
            )
            if (!resolved) return
            const patch = {
              [resolved.param]: resolved.scaled,
            } as Partial<SynthNodeData>
            // UI coalesce first so syncGraph mergePendingParams sees the value;
            // then push into Tone (start context if needed).
            scheduleParamUiUpdate(resolved.nodeId, patch, (nodeId, p) => {
              useSynthStore.getState().updateNodeData(nodeId, p)
            })
            apiRef.current.setParam(resolved.nodeId, patch)
            void apiRef.current.ensureAudio().then(() => {
              apiRef.current.setParam(resolved.nodeId, patch)
            })
          },
        },
        (list) => {
          setInputs(list)
          const map = useMidiMapStore.getState()
          // Drop stale port ids
          if (map.keyboardPortId && !list.some((i) => i.id === map.keyboardPortId)) {
            map.setKeyboardPortId(null)
          }
          if (map.controlPortId && !list.some((i) => i.id === map.controlPortId)) {
            map.setControlPortId(null)
          }
          // Single device: default both roles to that port
          if (list.length === 1) {
            const id = list[0]!.id
            if (!map.keyboardPortId) map.setKeyboardPortId(id)
            if (!map.controlPortId) map.setControlPortId(id)
          }
        },
      )
      midiRef.current = session
      const list = session.listInputs()
      setInputs(list)
      const map = useMidiMapStore.getState()
      if (list.length === 1) {
        const id = list[0]!.id
        if (!map.keyboardPortId) map.setKeyboardPortId(id)
        if (!map.controlPortId) map.setControlPortId(id)
      }
      session.setRoles({
        keyboardPortId: useMidiMapStore.getState().keyboardPortId,
        controlPortId: useMidiMapStore.getState().controlPortId,
      })
      setSessionActive(true)
      setMidiStatus('on')
    } catch {
      setSessionActive(false)
      setMidiStatus('error')
      setInputs([])
    }
  }, [setSessionActive])

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && useMidiMapStore.getState().learning) {
        e.preventDefault()
        useMidiMapStore.getState().cancelLearn()
        return
      }
      if (isTypingTarget(e.target)) return
      const ev = parseKeyboardNote(e, octaveBase.current, 'down')
      if (!ev) return
      e.preventDefault()
      if (ev.type === 'octave') {
        octaveBase.current = Math.min(
          96,
          Math.max(24, octaveBase.current + ev.delta * 12),
        )
        setOctave(octaveBase.current)
        return
      }
      if (ev.type === 'noteOn') {
        void apiRef.current.ensureAudio().then(() => {
          apiRef.current.noteOn(ev.midi)
        })
      }
    }
    const onUp = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return
      const ev = parseKeyboardNote(e, octaveBase.current, 'up')
      if (!ev || ev.type !== 'noteOff') return
      e.preventDefault()
      apiRef.current.noteOff(ev.midi)
    }
    const panic = () => apiRef.current.allNotesOff()
    const onVisibility = () => {
      if (document.hidden) panic()
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', panic)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', panic)
      document.removeEventListener('visibilitychange', onVisibility)
      midiRef.current?.disconnect()
      midiRef.current = null
      useMidiMapStore.getState().setSessionActive(false)
      panic()
    }
  }, [])

  const midiDeviceLabel = (() => {
    if (midiStatus !== 'on') return null
    const kb = inputs.find((i) => i.id === keyboardPortId)?.name
    const ctrl = inputs.find((i) => i.id === controlPortId)?.name
    if (kb && ctrl && kb === ctrl) return kb
    if (kb && ctrl) return `${kb} + ${ctrl}`
    return kb ?? ctrl ?? inputs[0]?.name ?? 'MIDI'
  })()

  return {
    enableMidi,
    midiStatus,
    midiDevice: midiDeviceLabel,
    octave,
    inputs,
    keyboardPortId,
    controlPortId,
    setKeyboardPortId,
    setControlPortId,
    learning,
    clearAllBindings,
    bindingCount,
  }
}
