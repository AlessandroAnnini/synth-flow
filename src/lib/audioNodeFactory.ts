import * as Tone from 'tone'
import { setAudioParam, type UpdateOpts } from '@/lib/paramSmooth'
import type { ModHandle, SynthNode, SynthNodeData } from '@/types'
import { NOISE_TYPE_GAIN } from '@/types'

export type ModTarget = Tone.ToneAudioNode | AudioParam

export type ToneBundle = {
  audioIn?: Tone.ToneAudioNode
  /** Named audio inputs (MIX inA / inB). */
  audioIns?: Partial<Record<string, Tone.ToneAudioNode>>
  audioOut?: Tone.ToneAudioNode
  /** CV processor input (ATT). */
  controlIn?: Tone.ToneAudioNode
  controlOut?: Tone.ToneAudioNode
  modIns?: Partial<Record<ModHandle, ModTarget>>
  dispose: () => void
  update: (data: SynthNodeData, opts?: UpdateOpts) => void
  setAmpModulated?: (modulated: boolean) => void
  setCutoffModulated?: (modulated: boolean) => void
  setFrequencyModulated?: (modulated: boolean) => void
  start?: () => void
  setRunning?: (running: boolean) => void
  /** One-shot ENV (Trig button). */
  triggerEnvelope?: () => void
  /** Sustained gate for keyboard / MIDI. */
  gateAttack?: (velocity?: number) => void
  gateRelease?: () => void
  /** Keyboard / MIDI pitch (MIDI note number). */
  setMidiPitch?: (midi: number) => void
  /** Live FFT bins (SCOPE); values typically in dB. */
  getSpectrum?: () => Float32Array
  /** Instantaneous CV sample (LFO) for animated VCF curve. */
  getCvSample?: () => number
  isCutoffModulated?: () => boolean
}

const midiToFreq = (midi: number, tuneCents: number) =>
  Tone.Frequency(midi + tuneCents / 100, 'midi').toFrequency()

/** Immediate set — mod restore / mute / note pitch (no zipper smoothing). */
function setSignalValue(signal: { value: unknown; overridden?: boolean }, value: number) {
  signal.overridden = false
  signal.value = value
}

export function createToneBundle(node: SynthNode): ToneBundle {
  const data = node.data
  switch (data.moduleType) {
    case 'vco': {
      const osc = new Tone.Oscillator({
        type: data.waveform,
        frequency: midiToFreq(data.pitch, data.tune),
      })
      const gain = new Tone.Gain(data.level)
      const panner = new Tone.Panner(data.pan)
      // External jack so applyConnections can disconnect without touching the osc chain
      const jack = new Tone.Gain(1)
      osc.connect(gain)
      gain.connect(panner)
      panner.connect(jack)
      let started = false
      let running = false
      let freqModulated = false
      let lastLevel = data.level
      let lastTune = data.tune
      let lastPitch = data.pitch
      let voiceMidi: number | null = null
      const restoreFreq = () => {
        const midi = voiceMidi ?? lastPitch
        setSignalValue(osc.frequency, midiToFreq(midi, lastTune))
      }
      return {
        audioOut: jack,
        modIns: { frequency: osc.frequency },
        start: () => {
          if (!started) {
            osc.start()
            started = true
          }
        },
        setRunning: (nextRunning) => {
          running = nextRunning
          if (!started && nextRunning) {
            osc.start()
            started = true
          }
          gain.gain.value = running ? lastLevel : 0
        },
        setFrequencyModulated: (modulated) => {
          if (freqModulated && !modulated) restoreFreq()
          freqModulated = modulated
          // Additive CV: keep pitch as base; LFO/ENV sum onto frequency
        },
        setMidiPitch: (midi) => {
          voiceMidi = midi
          setSignalValue(osc.frequency, midiToFreq(midi, lastTune))
        },
        update: (next, opts) => {
          if (next.moduleType !== 'vco') return
          osc.type = next.waveform
          lastTune = next.tune
          lastLevel = next.level
          lastPitch = next.pitch
          // Always apply base pitch so MIDI knobs stay audible under vibrato CV
          const freq =
            voiceMidi == null
              ? midiToFreq(next.pitch, next.tune)
              : midiToFreq(voiceMidi, next.tune)
          setAudioParam(osc.frequency, freq, {
            smooth: opts?.smooth && voiceMidi == null,
            floor: 20,
          })
          // Don't re-open the VCO while transport is stopped (keeps SCOPE quiet)
          setAudioParam(gain.gain, running ? next.level : 0, {
            smooth: opts?.smooth,
            floor: 0,
          })
          setAudioParam(panner.pan, next.pan, { smooth: opts?.smooth })
        },
        dispose: () => {
          osc.dispose()
          gain.dispose()
          panner.dispose()
          jack.dispose()
        },
      }
    }
    case 'vcf': {
      const filter = new Tone.Filter({
        type: data.filterType,
        frequency: data.cutoff,
        Q: data.resonance,
      })
      const dry = new Tone.Gain(1 - data.mix)
      const wet = new Tone.Gain(data.mix)
      const merge = new Tone.Gain(1)
      const input = new Tone.Gain(1)
      // Mod CV is normalized (~0..1 or −1..1); scale to Hz and sum onto base cutoff
      const CUTOFF_CV_HZ = 3500
      const cutoffCv = new Tone.Multiply(CUTOFF_CV_HZ)
      cutoffCv.connect(filter.frequency)
      let cutoffModulated = false
      let lastCutoff = data.cutoff
      input.connect(dry)
      input.connect(filter)
      filter.connect(wet)
      dry.connect(merge)
      wet.connect(merge)
      return {
        audioIn: input,
        audioOut: merge,
        modIns: { cutoff: cutoffCv },
        isCutoffModulated: () => cutoffModulated,
        setCutoffModulated: (modulated) => {
          if (cutoffModulated && !modulated) {
            setSignalValue(filter.frequency, lastCutoff)
          }
          cutoffModulated = modulated
        },
        update: (next, opts) => {
          if (next.moduleType !== 'vcf') return
          filter.type = next.filterType
          lastCutoff = next.cutoff
          // Base always tracks the knob (MIDI-learnable even while CV is patched)
          setAudioParam(filter.frequency, next.cutoff, {
            smooth: opts?.smooth,
            floor: 20,
          })
          setAudioParam(filter.Q, next.resonance, {
            smooth: opts?.smooth,
            floor: 0.001,
          })
          setAudioParam(dry.gain, 1 - next.mix, { smooth: opts?.smooth, floor: 0 })
          setAudioParam(wet.gain, next.mix, { smooth: opts?.smooth, floor: 0 })
        },
        dispose: () => {
          cutoffCv.dispose()
          input.dispose()
          filter.dispose()
          dry.dispose()
          wet.dispose()
          merge.dispose()
        },
      }
    }
    case 'vca': {
      const amp = new Tone.Gain(data.muted ? 0 : data.gain)
      const jack = new Tone.Gain(1)
      amp.connect(jack)
      const depth = new Tone.Multiply(data.muted ? 0 : data.gain)
      depth.connect(amp.gain)
      let ampModulated = false
      return {
        audioIn: amp,
        audioOut: jack,
        modIns: { amplitude: depth },
        setAmpModulated: (modulated) => {
          ampModulated = modulated
          if (modulated) amp.gain.value = 0
        },
        update: (next, opts) => {
          if (next.moduleType !== 'vca') return
          const g = next.muted ? 0 : next.gain
          // Multiply factor — ramp when Tone exposes rampTo, else hard set
          setAudioParam(depth, g, { smooth: opts?.smooth, floor: 0 })
          if (ampModulated) {
            amp.gain.value = 0
          } else {
            setAudioParam(amp.gain, g, { smooth: opts?.smooth, floor: 0 })
          }
        },
        dispose: () => {
          depth.dispose()
          amp.dispose()
          jack.dispose()
        },
      }
    }
    case 'env': {
      const env = new Tone.Envelope({
        attack: Math.max(0.001, data.attack),
        decay: Math.max(0.001, data.decay),
        sustain: data.sustain,
        release: Math.max(0.001, data.release),
      })
      const jack = new Tone.Gain(1)
      env.connect(jack)
      let delay = Math.max(0, data.delay)
      let hold = Math.max(0, data.hold)
      let attack = Math.max(0.001, data.attack)
      let decay = Math.max(0.001, data.decay)
      let release = Math.max(0.001, data.release)
      return {
        controlOut: jack,
        triggerEnvelope: () => {
          // Delay postpones the one-shot; hold extends the sustain portion
          const t = Tone.now() + delay
          const dur =
            attack + hold + decay + Math.max(0.08, release * 0.35)
          env.triggerAttackRelease(dur, t)
        },
        gateAttack: () => {
          env.triggerAttack(Tone.now() + delay)
        },
        gateRelease: () => {
          env.triggerRelease()
        },
        update: (next) => {
          if (next.moduleType !== 'env') return
          delay = Math.max(0, next.delay)
          hold = Math.max(0, next.hold)
          attack = Math.max(0.001, next.attack)
          decay = Math.max(0.001, next.decay)
          release = Math.max(0.001, next.release)
          env.attack = attack
          env.decay = decay
          env.sustain = next.sustain
          env.release = release
        },
        dispose: () => {
          env.dispose()
          jack.dispose()
        },
      }
    }
    case 'lfo': {
      const lfo = new Tone.LFO({
        type: data.waveform,
        frequency: data.rate,
        min: data.min,
        max: data.max,
      }).start()
      // Jack so we never call lfo.disconnect() (would tear external wiring oddly)
      const jack = new Tone.Gain(1)
      const wave = new Tone.Waveform(64)
      lfo.connect(jack)
      lfo.connect(wave)
      return {
        controlOut: jack,
        getCvSample: () => {
          const buf = wave.getValue()
          if (!buf.length) return (data.min + data.max) / 2
          let sum = 0
          for (let i = 0; i < buf.length; i++) sum += buf[i]!
          return sum / buf.length
        },
        update: (next, opts) => {
          if (next.moduleType !== 'lfo') return
          lfo.type = next.waveform
          setAudioParam(lfo.frequency, next.rate, {
            smooth: opts?.smooth,
            floor: 0.01,
          })
          // min/max are LFO properties, not AudioParams
          lfo.min = next.min
          lfo.max = next.max
        },
        dispose: () => {
          wave.dispose()
          lfo.dispose()
          jack.dispose()
        },
      }
    }
    case 'out': {
      const gain = new Tone.Gain(data.level)
      gain.connect(Tone.getDestination())
      return {
        audioIn: gain,
        update: (next, opts) => {
          if (next.moduleType !== 'out') return
          setAudioParam(gain.gain, next.level, { smooth: opts?.smooth, floor: 0 })
        },
        dispose: () => {
          try {
            gain.disconnect()
          } catch {
            /* already disconnected */
          }
          gain.dispose()
        },
      }
    }
    case 'scope': {
      const input = new Tone.Gain(1)
      const output = new Tone.Gain(1)
      const analyser = new Tone.Analyser('fft', data.fftSize ?? 256)
      // Tap without breaking the chain
      input.connect(analyser)
      input.connect(output)
      return {
        audioIn: input,
        audioOut: output,
        getSpectrum: () => {
          const v = analyser.getValue()
          return (Array.isArray(v) ? v[0]! : v) as Float32Array
        },
        update: (next) => {
          if (next.moduleType !== 'scope') return
          const size = next.fftSize ?? 256
          if (analyser.size !== size) analyser.size = size
        },
        dispose: () => {
          analyser.dispose()
          input.dispose()
          output.dispose()
        },
      }
    }
    case 'mix': {
      const chA = new Tone.Gain(data.gainA)
      const chB = new Tone.Gain(data.gainB)
      const master = new Tone.Gain(data.level)
      const jack = new Tone.Gain(1)
      chA.connect(master)
      chB.connect(master)
      master.connect(jack)
      return {
        audioIns: { inA: chA, inB: chB },
        audioOut: jack,
        update: (next, opts) => {
          if (next.moduleType !== 'mix') return
          setAudioParam(chA.gain, next.gainA, { smooth: opts?.smooth, floor: 0 })
          setAudioParam(chB.gain, next.gainB, { smooth: opts?.smooth, floor: 0 })
          setAudioParam(master.gain, next.level, {
            smooth: opts?.smooth,
            floor: 0,
          })
        },
        dispose: () => {
          chA.dispose()
          chB.dispose()
          master.dispose()
          jack.dispose()
        },
      }
    }
    case 'noise': {
      const noise = new Tone.Noise(data.noiseType)
      const typeGain = NOISE_TYPE_GAIN[data.noiseType]
      const gain = new Tone.Gain(data.level * typeGain)
      const jack = new Tone.Gain(1)
      noise.connect(gain)
      gain.connect(jack)
      let started = false
      let running = false
      let lastLevel = data.level
      let lastType = data.noiseType
      const effective = () => lastLevel * NOISE_TYPE_GAIN[lastType]
      return {
        audioOut: jack,
        start: () => {
          if (!started) {
            noise.start()
            started = true
          }
        },
        setRunning: (nextRunning) => {
          running = nextRunning
          if (!started && nextRunning) {
            noise.start()
            started = true
          }
          gain.gain.value = running ? effective() : 0
        },
        update: (next, opts) => {
          if (next.moduleType !== 'noise') return
          noise.type = next.noiseType
          lastType = next.noiseType
          lastLevel = next.level
          setAudioParam(gain.gain, running ? effective() : 0, {
            smooth: opts?.smooth,
            floor: 0,
          })
        },
        dispose: () => {
          try {
            noise.stop()
          } catch {
            /* never started */
          }
          noise.dispose()
          gain.dispose()
          jack.dispose()
        },
      }
    }
    case 'att': {
      const mult = new Tone.Multiply(data.depth)
      const jack = new Tone.Gain(1)
      mult.connect(jack)
      return {
        controlIn: mult,
        controlOut: jack,
        update: (next, opts) => {
          if (next.moduleType !== 'att') return
          setAudioParam(mult, next.depth, { smooth: opts?.smooth })
        },
        dispose: () => {
          mult.dispose()
          jack.dispose()
        },
      }
    }
  }
}
