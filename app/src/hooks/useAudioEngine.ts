import { useEffect, useRef, useState } from 'react'
import { createAudioEngine, type AudioEngine } from '@/lib/audioEngine'
import { useSynthStore } from '@/stores/synthStore'

export function useAudioEngine() {
  const engineRef = useRef<AudioEngine | null>(null)
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const nodes = useSynthStore((s) => s.nodes)
  const edges = useSynthStore((s) => s.edges)

  if (!engineRef.current) {
    engineRef.current = createAudioEngine()
  }

  useEffect(() => {
    const engine = engineRef.current!
    return () => engine.dispose()
  }, [])

  useEffect(() => {
    if (!ready) return
    engineRef.current?.updateNodes(nodes)
  }, [nodes, ready])

  useEffect(() => {
    if (!ready) return
    engineRef.current?.updateConnections(edges)
  }, [edges, ready])

  const ensureStarted = async () => {
    const engine = engineRef.current!
    if (!engine.isReady()) {
      await engine.init()
      setReady(true)
      engine.updateNodes(useSynthStore.getState().nodes)
      engine.updateConnections(useSynthStore.getState().edges)
    }
  }

  const togglePlay = async () => {
    await ensureStarted()
    engineRef.current!.togglePlay()
    setPlaying(engineRef.current!.isPlaying())
  }

  const triggerEnvelope = async (nodeId: string) => {
    await ensureStarted()
    engineRef.current?.triggerEnvelope(nodeId)
  }

  return { ready, playing, togglePlay, triggerEnvelope, ensureStarted }
}
