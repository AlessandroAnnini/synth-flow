import * as Tone from 'tone'
import type { SynthNode, SynthNodeData } from '@/types'

export type ToneBundle = {
  input?: Tone.ToneAudioNode
  output: Tone.ToneAudioNode
  dispose: () => void
  update: (data: SynthNodeData) => void
  start?: () => void
  stop?: () => void
  triggerEnvelope?: () => void
}

const midiToFreq = (midi: number, tuneCents: number) =>
  Tone.Frequency(midi + tuneCents / 100, 'midi').toFrequency()

export function createToneBundle(node: SynthNode): ToneBundle {
  const data = node.data
  switch (data.moduleType) {
    case 'vco': {
      const osc = new Tone.Oscillator({
        type: data.waveform === 'noise' ? 'sine' : data.waveform,
        frequency: midiToFreq(data.pitch, data.tune),
      })
      const gain = new Tone.Gain(data.level)
      const panner = new Tone.Panner(data.pan)
      osc.connect(gain)
      gain.connect(panner)
      return {
        output: panner,
        start: () => {
          if (osc.state !== 'started') osc.start()
        },
        stop: () => {
          if (osc.state === 'started') osc.stop()
        },
        update: (next) => {
          if (next.moduleType !== 'vco') return
          if (next.waveform !== 'noise') osc.type = next.waveform
          osc.frequency.rampTo(midiToFreq(next.pitch, next.tune), 0.03)
          gain.gain.rampTo(next.level, 0.03)
          panner.pan.rampTo(next.pan, 0.03)
        },
        dispose: () => {
          osc.dispose()
          gain.dispose()
          panner.dispose()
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
      input.connect(dry)
      input.connect(filter)
      filter.connect(wet)
      dry.connect(merge)
      wet.connect(merge)
      return {
        input,
        output: merge,
        update: (next) => {
          if (next.moduleType !== 'vcf') return
          filter.type = next.filterType
          filter.frequency.rampTo(next.cutoff, 0.03)
          filter.Q.rampTo(next.resonance, 0.03)
          dry.gain.rampTo(1 - next.mix, 0.03)
          wet.gain.rampTo(next.mix, 0.03)
        },
        dispose: () => {
          input.dispose()
          filter.dispose()
          dry.dispose()
          wet.dispose()
          merge.dispose()
        },
      }
    }
    case 'vca': {
      const gain = new Tone.Gain(data.muted ? 0 : data.gain)
      return {
        input: gain,
        output: gain,
        update: (next) => {
          if (next.moduleType !== 'vca') return
          gain.gain.rampTo(next.muted ? 0 : next.gain, 0.03)
        },
        dispose: () => gain.dispose(),
      }
    }
    case 'env': {
      const env = new Tone.Envelope({
        attack: data.attack,
        decay: data.decay,
        sustain: data.sustain,
        release: data.release,
      })
      const gain = new Tone.Gain(0)
      env.connect(gain.gain)
      return {
        input: gain,
        output: gain,
        triggerEnvelope: () => env.triggerAttackRelease(data.attack + data.hold + data.decay + 0.2),
        update: (next) => {
          if (next.moduleType !== 'env') return
          env.attack = next.attack
          env.decay = next.decay
          env.sustain = next.sustain
          env.release = next.release
        },
        dispose: () => {
          env.dispose()
          gain.dispose()
        },
      }
    }
  }
}
