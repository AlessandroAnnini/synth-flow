import * as Tone from 'tone'
import type { FilterType, SynthEdge, SynthNode, SynthNodeData } from '@/types'
import {
  applyConnections,
  amplitudeModulatedTargets,
  resetConnections,
} from '@/lib/audioConnectionManager'
import { createToneBundle, type ToneBundle } from '@/lib/audioNodeFactory'
import {
  allNotesOff as clearVoice,
  createMonoVoice,
  noteOff as voiceNoteOff,
  noteOn as voiceNoteOn,
} from '@/lib/monoVoice'
import { isSpectrumSilent } from '@/lib/filterResponse'
import { mergePendingParams } from '@/lib/paramUiCoalesce'
import { topologySignature } from '@/lib/topologySignature'

/** Live params for VCF frequency-response plot (cutoff follows LFO when patched). */
export type VcfCurveModel = {
  filterType: FilterType
  cutoff: number
  resonance: number
  mix: number
  modulated: boolean
}

export type AudioEngine = {
  syncGraph: (nodes: SynthNode[], edges: SynthEdge[]) => void
  setParam: (nodeId: string, patch: Partial<SynthNodeData>) => void
  setTransport: (playing: boolean) => Promise<void>
  triggerEnvelope: (nodeId: string) => void
  triggerAllEnvelopes: () => void
  noteOn: (midi: number, velocity?: number) => void
  noteOff: (midi: number) => void
  allNotesOff: () => void
  /** Live FFT from a SCOPE node; null if missing / not ready. */
  getSpectrum: (nodeId: string) => Float32Array | null
  /** AudioContext sample rate (fallback 44100 before start). */
  getSampleRate: () => number
  getVcfCurveModel: (nodeId: string) => VcfCurveModel | null
  dispose: () => void
  isReady: () => boolean
  isPlaying: () => boolean
  isDisposed: () => boolean
}

export function createAudioEngine(): AudioEngine {
  const bundles = new Map<string, ToneBundle>()
  const bundleTypes = new Map<string, string>()
  const voice = createMonoVoice()
  let ready = false
  let playing = false
  let disposed = false
  let pending: { nodes: SynthNode[]; edges: SynthEdge[] } | null = null
  let lastTopologyKey: string | null = null
  /** Tone.now() deadline — keep SCOPE live through ENV release / Trig tails. */
  let envTailUntil = 0

  const disposeAll = () => {
    resetConnections()
    for (const b of bundles.values()) b.dispose()
    bundles.clear()
    bundleTypes.clear()
  }

  const nowSec = () => {
    try {
      return Tone.now()
    } catch {
      return performance.now() / 1000
    }
  }

  const envDurations = () => {
    let release = 0.45
    let oneShot = 0.9
    if (!pending) return { release, oneShot }
    for (const n of pending.nodes) {
      if (n.data.moduleType !== 'env') continue
      const d = n.data
      release = Math.max(release, d.release)
      oneShot = Math.max(
        oneShot,
        d.delay +
          d.attack +
          d.hold +
          d.decay +
          Math.max(0.08, d.release * 0.35) +
          0.05,
      )
    }
    return { release, oneShot }
  }

  const armEnvTail = (seconds: number) => {
    envTailUntil = Math.max(envTailUntil, nowSec() + seconds)
  }

  /** True when an ENV→amp path gates the voice (starter patch). */
  const hasGatedAmplitude = () =>
    Boolean(pending && amplitudeModulatedTargets(pending.edges).size > 0)

  /**
   * SCOPE follows notes/Trig — not free-running VCOs. While Play is on, oscillators
   * still run into pre-VCA taps; we suppress that so the plot idles until a trigger.
   */
  const isSpectrumLive = () => {
    if (!playing) return false
    if (!hasGatedAmplitude()) return true
    if (voice.held.length > 0) return true
    return nowSec() < envTailUntil
  }

  const fireAllEnvelopes = () => {
    for (const b of bundles.values()) b.triggerEnvelope?.()
    armEnvTail(envDurations().oneShot)
  }

  const gateAttackAll = () => {
    for (const b of bundles.values()) b.gateAttack?.()
  }

  const gateReleaseAll = () => {
    for (const b of bundles.values()) b.gateRelease?.()
    armEnvTail(envDurations().release + 0.05)
  }

  const setAllVcoPitch = (midi: number) => {
    for (const b of bundles.values()) b.setMidiPitch?.(midi)
  }

  const dataFor = (node: SynthNode): SynthNodeData =>
    mergePendingParams(node.id, node.data)

  const sync = (nodes: SynthNode[], edges: SynthEdge[]) => {
    try {
      const topo = topologySignature(nodes, edges)
      const topologyChanged = lastTopologyKey === null || topo !== lastTopologyKey

      const ids = new Set(nodes.map((n) => n.id))
      for (const id of [...bundles.keys()]) {
        if (!ids.has(id)) {
          bundles.get(id)?.dispose()
          bundles.delete(id)
          bundleTypes.delete(id)
        }
      }

      if (topologyChanged) {
        const ampMods = amplitudeModulatedTargets(edges)
        const cutoffMods = new Set(
          edges.filter((e) => e.targetHandle === 'cutoff').map((e) => e.target),
        )
        const freqMods = new Set(
          edges
            .filter((e) => e.targetHandle === 'frequency')
            .map((e) => e.target),
        )

        for (const node of nodes) {
          const wantType = node.data.moduleType
          let bundle = bundles.get(node.id)
          if (bundle && bundleTypes.get(node.id) !== wantType) {
            bundle.dispose()
            bundles.delete(node.id)
            bundleTypes.delete(node.id)
            bundle = undefined
          }
          if (!bundle) {
            bundle = createToneBundle(node)
            bundles.set(node.id, bundle)
            bundleTypes.set(node.id, wantType)
          }
          bundle.setAmpModulated?.(ampMods.has(node.id))
          bundle.setCutoffModulated?.(cutoffMods.has(node.id))
          bundle.setFrequencyModulated?.(freqMods.has(node.id))
          bundle.update(dataFor(node))
        }

        applyConnections(bundles, edges)
        // Tone Signal.connect zeros Param destinations — re-apply knobs so MIDI/UI
        // base values stay audible under additive CV (cutoff / vibrato / amp depth).
        for (const node of nodes) {
          bundles.get(node.id)?.update(dataFor(node))
        }
        lastTopologyKey = topo
      } else {
        for (const node of nodes) {
          const bundle = bundles.get(node.id)
          if (!bundle) continue
          bundle.update(dataFor(node))
        }
      }

      if (playing) {
        for (const b of bundles.values()) {
          b.start?.()
          b.setRunning?.(true)
        }
      }
    } catch (err) {
      console.error('[audio] sync failed', err)
    }
  }

  return {
    syncGraph(nodes, edges) {
      if (disposed) return
      pending = { nodes, edges }
      if (!ready) return
      sync(nodes, edges)
    },

    setParam(nodeId, patch) {
      if (disposed) return
      if (!pending) return
      const node = pending.nodes.find((n) => n.id === nodeId)
      if (!node) return
      const merged = { ...dataFor(node), ...patch } as SynthNodeData
      pending = {
        nodes: pending.nodes.map((n) =>
          n.id === nodeId ? { ...n, data: merged } : n,
        ),
        edges: pending.edges,
      }
      if (!ready) return
      // Smooth only the MIDI/control hot path — syncGraph catch-ups stay immediate
      bundles.get(nodeId)?.update(merged, { smooth: true })
    },

    async setTransport(nextPlaying) {
      if (disposed) return
      if (nextPlaying) {
        await Tone.start()
        // Lower scheduling latency for live keyboard / MIDI
        Tone.getContext().lookAhead = 0.01
        ready = true
        Tone.getDestination().mute = false
        playing = true
        lastTopologyKey = null
        if (pending) sync(pending.nodes, pending.edges)
        for (const b of bundles.values()) {
          b.start?.()
          b.setRunning?.(true)
        }
      } else {
        playing = false
        envTailUntil = 0
        clearVoice(voice)
        for (const b of bundles.values()) b.gateRelease?.()
        for (const b of bundles.values()) b.setRunning?.(false)
        Tone.getDestination().mute = true
      }
    },

    triggerEnvelope(nodeId) {
      if (disposed) return
      bundles.get(nodeId)?.triggerEnvelope?.()
      armEnvTail(envDurations().oneShot)
    },

    triggerAllEnvelopes() {
      if (disposed) return
      fireAllEnvelopes()
    },

    noteOn(midi, _velocity = 1) {
      if (disposed || !ready) return
      const result = voiceNoteOn(voice, midi)
      if (result.type === 'ignore') return
      setAllVcoPitch(result.midi)
      if (result.type === 'attack') gateAttackAll()
      // retrigger: pitch changes, keep gate open (legato)
    },

    noteOff(midi) {
      if (disposed || !ready) return
      const result = voiceNoteOff(voice, midi)
      if (result.type === 'ignore') return
      if (result.type === 'release') {
        gateReleaseAll()
        return
      }
      setAllVcoPitch(result.midi)
    },

    allNotesOff() {
      if (disposed) return
      clearVoice(voice)
      envTailUntil = 0
      for (const b of bundles.values()) b.gateRelease?.()
    },

    getSpectrum(nodeId) {
      if (disposed || !ready || !isSpectrumLive()) return null
      try {
        if (Tone.getDestination().mute) return null
      } catch {
        return null
      }
      const spectrum = bundles.get(nodeId)?.getSpectrum?.()
      if (!spectrum || isSpectrumSilent(spectrum)) return null
      return spectrum
    },

    getSampleRate() {
      if (disposed || !ready) return 44100
      try {
        return Tone.getContext().sampleRate
      } catch {
        return 44100
      }
    },

    getVcfCurveModel(nodeId) {
      if (disposed || !pending) return null
      const node = pending.nodes.find((n) => n.id === nodeId)
      if (!node || node.data.moduleType !== 'vcf') return null
      const data = node.data
      let cutoff = data.cutoff
      let modulated = Boolean(bundles.get(nodeId)?.isCutoffModulated?.())
      if (!modulated && pending.edges.some(
        (e) => e.target === nodeId && e.targetHandle === 'cutoff',
      )) {
        modulated = true
      }
      if (modulated) {
        const edge = pending.edges.find(
          (e) => e.target === nodeId && e.targetHandle === 'cutoff',
        )
        if (edge) {
          const sample = bundles.get(edge.source)?.getCvSample?.()
          if (sample != null && Number.isFinite(sample)) {
            // Base + normalized CV × same scale as VCF cutoffCv
            cutoff = Math.min(
              12000,
              Math.max(20, data.cutoff + sample * 3500),
            )
          }
        }
      }
      return {
        filterType: data.filterType,
        cutoff,
        resonance: data.resonance,
        mix: data.mix,
        modulated,
      }
    },

    dispose() {
      clearVoice(voice)
      disposeAll()
      ready = false
      playing = false
      disposed = true
      pending = null
      lastTopologyKey = null
    },

    isReady: () => ready && !disposed,
    isPlaying: () => playing && ready && !disposed,
    isDisposed: () => disposed,
  }
}
