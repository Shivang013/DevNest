import { useEffect, useRef, useState } from 'react'

const chordProgression = [
  { notes: [261.63, 329.63, 392, 493.88], bass: 130.81 },
  { notes: [220, 261.63, 329.63, 392], bass: 110 },
  { notes: [174.61, 220, 261.63, 329.63], bass: 87.31 },
  { notes: [196, 246.94, 293.66, 392], bass: 98 },
]
const bpm = 76

function createReverbImpulse(context) {
  const duration = 1.8
  const buffer = context.createBuffer(
    2,
    Math.floor(context.sampleRate * duration),
    context.sampleRate,
  )

  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const data = buffer.getChannelData(channel)
    for (let index = 0; index < data.length; index += 1) {
      const decay = (1 - index / data.length) ** 2.4
      data[index] = (Math.random() * 2 - 1) * decay
    }
  }

  return buffer
}

function createNoiseBuffer(context) {
  const buffer = context.createBuffer(
    1,
    context.sampleRate * 2,
    context.sampleRate,
  )
  const data = buffer.getChannelData(0)

  for (let index = 0; index < data.length; index += 1) {
    data[index] = Math.random() * 2 - 1
  }

  return buffer
}

function playPluck(context, output, frequency, startAt, strength = 1) {
  const oscillator = context.createOscillator()
  const overtone = context.createOscillator()
  const envelope = context.createGain()
  const overtoneGain = context.createGain()

  oscillator.type = 'triangle'
  oscillator.frequency.value = frequency
  overtone.type = 'sine'
  overtone.frequency.value = frequency * 2
  envelope.gain.setValueAtTime(0.0001, startAt)
  envelope.gain.exponentialRampToValueAtTime(0.12 * strength, startAt + 0.025)
  envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + 1.35)
  overtoneGain.gain.value = 0.19
  oscillator.connect(envelope)
  overtone.connect(overtoneGain)
  overtoneGain.connect(envelope)
  envelope.connect(output)
  oscillator.start(startAt)
  overtone.start(startAt)
  oscillator.stop(startAt + 1.4)
  overtone.stop(startAt + 1.4)
}

function playBass(context, output, frequency, startAt) {
  const oscillator = context.createOscillator()
  const envelope = context.createGain()

  oscillator.type = 'sine'
  oscillator.frequency.value = frequency / 2
  envelope.gain.setValueAtTime(0.0001, startAt)
  envelope.gain.exponentialRampToValueAtTime(0.075, startAt + 0.04)
  envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.75)
  oscillator.connect(envelope)
  envelope.connect(output)
  oscillator.start(startAt)
  oscillator.stop(startAt + 0.8)
}

function playKick(context, output, startAt) {
  const oscillator = context.createOscillator()
  const envelope = context.createGain()

  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(92, startAt)
  oscillator.frequency.exponentialRampToValueAtTime(48, startAt + 0.14)
  envelope.gain.setValueAtTime(0.0001, startAt)
  envelope.gain.exponentialRampToValueAtTime(0.12, startAt + 0.012)
  envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.34)
  oscillator.connect(envelope)
  envelope.connect(output)
  oscillator.start(startAt)
  oscillator.stop(startAt + 0.36)
}

function playNoise(context, noiseBuffer, output, startAt, isSnare) {
  const source = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const envelope = context.createGain()
  const duration = isSnare ? 0.16 : 0.045

  source.buffer = noiseBuffer
  filter.type = isSnare ? 'lowpass' : 'highpass'
  filter.frequency.value = isSnare ? 1800 : 6800
  envelope.gain.setValueAtTime(0.0001, startAt)
  envelope.gain.exponentialRampToValueAtTime(
    isSnare ? 0.018 : 0.008,
    startAt + 0.008,
  )
  envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
  source.connect(filter)
  filter.connect(envelope)
  envelope.connect(output)
  source.start(startAt)
  source.stop(startAt + duration + 0.01)
}

function closeAudioEngine(engine) {
  window.clearInterval(engine.schedulerId)
  if (engine.context.state !== 'closed') {
    return engine.context.close()
  }
  return Promise.resolve()
}

export default function useFocusMusic() {
  const [musicEnabled, setMusicEnabled] = useState(false)
  const [musicLoading, setMusicLoading] = useState(false)
  const [musicVolume, setMusicVolume] = useState(24)
  const [musicError, setMusicError] = useState('')
  const audioEngineRef = useRef(null)
  const musicStartingRef = useRef(false)

  useEffect(
    () => () => {
      const engine = audioEngineRef.current
      audioEngineRef.current = null
      if (engine) {
        closeAudioEngine(engine).catch((error) => {
          console.error('Could not close the focus music audio context.', error)
        })
      }
    },
    [],
  )

  const stopMusic = async () => {
    const engine = audioEngineRef.current
    if (!engine) {
      setMusicEnabled(false)
      return
    }

    audioEngineRef.current = null

    try {
      await closeAudioEngine(engine)
      setMusicEnabled(false)
      setMusicError('')
    } catch (error) {
      setMusicError(`Could not stop the music: ${error.message}`)
    }
  }

  const startMusic = async () => {
    if (musicStartingRef.current || audioEngineRef.current) return

    const AudioContextConstructor =
      window.AudioContext || window.webkitAudioContext

    if (!AudioContextConstructor) {
      setMusicError('Lo-fi music is not supported in this browser.')
      return
    }

    musicStartingRef.current = true
    setMusicLoading(true)
    let context

    try {
      context = new AudioContextConstructor()
      await context.resume()

      const masterGain = context.createGain()
      const compressor = context.createDynamicsCompressor()
      const warmthFilter = context.createBiquadFilter()
      const dryGain = context.createGain()
      const reverb = context.createConvolver()
      const wetGain = context.createGain()
      const noiseBuffer = createNoiseBuffer(context)

      masterGain.gain.value = (musicVolume / 100) * 0.65
      warmthFilter.type = 'lowpass'
      warmthFilter.frequency.value = 4200
      warmthFilter.Q.value = 0.45
      dryGain.gain.value = 0.86
      reverb.buffer = createReverbImpulse(context)
      wetGain.gain.value = 0.2
      compressor.threshold.value = -18
      compressor.knee.value = 20
      compressor.ratio.value = 3
      compressor.attack.value = 0.01
      compressor.release.value = 0.24

      warmthFilter.connect(dryGain)
      dryGain.connect(masterGain)
      warmthFilter.connect(reverb)
      reverb.connect(wetGain)
      wetGain.connect(masterGain)
      masterGain.connect(compressor)
      compressor.connect(context.destination)

      const stepDuration = 60 / bpm / 2
      const melodyPattern = [0, 1, 2, 1, 3, 2, 1, 2]
      let stepIndex = 0
      let nextStepAt = context.currentTime + 0.05

      const scheduleStep = () => {
        while (nextStepAt < context.currentTime + 0.15) {
          const position = stepIndex % 32
          const chord = chordProgression[Math.floor(position / 8)]
          const beat = position % 8
          const melodyNote = chord.notes[melodyPattern[beat]]
          const swing = beat % 2 === 1 ? stepDuration * 0.08 : 0
          const startAt = nextStepAt + swing

          playPluck(
            context,
            warmthFilter,
            melodyNote * (beat === 0 || beat === 4 ? 2 : 1),
            startAt,
            beat === 0 ? 0.82 : 0.58,
          )

          if (beat === 0 || beat === 4) {
            playBass(context, warmthFilter, chord.bass, startAt)
          }
          if (beat === 0) playKick(context, warmthFilter, startAt)
          if (beat === 2 || beat === 6) {
            playNoise(context, noiseBuffer, warmthFilter, startAt, true)
          } else if (beat % 2 === 1) {
            playNoise(context, noiseBuffer, warmthFilter, startAt, false)
          }

          stepIndex += 1
          nextStepAt += stepDuration
        }
      }

      const schedulerId = window.setInterval(scheduleStep, 80)
      audioEngineRef.current = { context, masterGain, schedulerId }
      setMusicEnabled(true)
      setMusicError('')
    } catch (error) {
      if (context && context.state !== 'closed') {
        try {
          await context.close()
        } catch (closeError) {
          setMusicError(
            `Could not start the music: ${error.message}. Audio cleanup also failed: ${closeError.message}`,
          )
          return
        }
      }
      setMusicError(`Could not start the music: ${error.message}`)
    } finally {
      musicStartingRef.current = false
      setMusicLoading(false)
    }
  }

  const toggleMusic = () => {
    if (musicEnabled) {
      stopMusic()
    } else {
      startMusic()
    }
  }

  const updateMusicVolume = (event) => {
    const nextVolume = Number(event.target.value)
    setMusicVolume(nextVolume)

    const engine = audioEngineRef.current
    if (engine) {
      engine.masterGain.gain.setTargetAtTime(
        (nextVolume / 100) * 0.65,
        engine.context.currentTime,
        0.15,
      )
    }
  }

  return {
    musicEnabled,
    musicError,
    musicLoading,
    musicVolume,
    toggleMusic,
    updateMusicVolume,
  }
}
