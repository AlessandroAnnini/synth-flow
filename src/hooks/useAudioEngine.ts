import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createAudioEngine,
  type AudioEngine,
  type VcfCurveModel,
} from '@/lib/audioEngine'
import { useSynthStore } from '@/stores/synthStore'
import type { SynthNodeData } from '@/types'

function getEngine(ref: { current: AudioEngine | null }): AudioEngine {
  if (!ref.current || ref.current.isDisposed()) {
    ref.current = createAudioEngine()
  }
  return ref.current
}

export function useAudioEngine() {
  const engineRef = useRef<AudioEngine | null>(null)
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const nodes = useSynthStore((s) => s.nodes)
  const edges = useSynthStore((s) => s.edges)

  useEffect(() => {
    const engine = getEngine(engineRef)
    return () => engine.dispose()
  }, [])

  useEffect(() => {
    getEngine(engineRef).syncGraph(nodes, edges)
  }, [nodes, edges])

  const ensureAudio = useCallback(async () => {
    const engine = getEngine(engineRef)
    // After Stop, ready stays true but transport is off — restart if needed
    if (!engine.isPlaying()) {
      await engine.setTransport(true)
      setReady(true)
      setPlaying(true)
    }
  }, [])

  const togglePlay = useCallback(async () => {
    const engine = getEngine(engineRef)
    const next = !playing
    await engine.setTransport(next)
    setReady(engine.isReady())
    setPlaying(next)
  }, [playing])

  const triggerEnvelope = useCallback(
    async (nodeId: string) => {
      await ensureAudio()
      getEngine(engineRef).triggerEnvelope(nodeId)
    },
    [ensureAudio],
  )

  const triggerAllEnvelopes = useCallback(async () => {
    await ensureAudio()
    getEngine(engineRef).triggerAllEnvelopes()
  }, [ensureAudio])

  const noteOn = useCallback((midi: number, velocity?: number) => {
    getEngine(engineRef).noteOn(midi, velocity)
  }, [])

  const noteOff = useCallback((midi: number) => {
    getEngine(engineRef).noteOff(midi)
  }, [])

  const allNotesOff = useCallback(() => {
    getEngine(engineRef).allNotesOff()
  }, [])

  const setParam = useCallback((nodeId: string, patch: Partial<SynthNodeData>) => {
    getEngine(engineRef).setParam(nodeId, patch)
  }, [])

  // Gate here too so a stale engine after HMR can't keep painting when Stopped.
  const getSpectrum = useCallback(
    (nodeId: string) => {
      if (!playing) return null
      return getEngine(engineRef).getSpectrum(nodeId)
    },
    [playing],
  )

  const getSampleRate = useCallback(() => {
    return getEngine(engineRef).getSampleRate()
  }, [])

  const getVcfCurveModel = useCallback((nodeId: string): VcfCurveModel | null => {
    return getEngine(engineRef).getVcfCurveModel(nodeId)
  }, [])

  return {
    ready,
    playing,
    togglePlay,
    triggerEnvelope,
    triggerAllEnvelopes,
    ensureAudio,
    noteOn,
    noteOff,
    allNotesOff,
    setParam,
    getSpectrum,
    getSampleRate,
    getVcfCurveModel,
  }
}
