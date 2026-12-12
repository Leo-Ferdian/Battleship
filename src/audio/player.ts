import { HAPTICS, RECIPES, type SoundName } from './recipes'

export interface SoundPlayer {
  play(name: SoundName): void
}

export interface PlayerOptions {
  /** Read at every play, so the setting applies straight away. */
  soundOn: () => boolean
  hapticsOn: () => boolean
  /** 0 to 1, read at every play. Defaults to full. */
  volume?: () => number
  /** The radar ping can be switched off alone. Defaults to on. */
  pingOn?: () => boolean
  /** Returns the browser's AudioContext class, or undefined where there is none. */
  audioContext?: () => typeof AudioContext | undefined
  vibrate?: (pattern: number[]) => void
}

const MASTER_GAIN = 0.35

/** A one-second buffer of white noise, shared by every noise part. */
function noiseBuffer(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(
    1,
    context.sampleRate * 2,
    context.sampleRate,
  )
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}

/**
 * Plays the sounds and vibrations. Both are extras: if the browser has no audio or no
 * vibration, or the setting is off, `play` quietly does nothing. The audio context is
 * created on first use, which always follows a click, as browsers require.
 */
export function createSoundPlayer(options: PlayerOptions): SoundPlayer {
  const {
    soundOn,
    hapticsOn,
    volume = () => 1,
    pingOn = () => true,
    audioContext = () =>
      typeof window === 'undefined' ? undefined : window.AudioContext,
    vibrate = (pattern) => {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(pattern)
      }
    },
  } = options
  let context: AudioContext | null = null
  let noise: AudioBuffer | null = null

  function sound(name: SoundName): void {
    const Context = audioContext()
    if (Context === undefined) return
    context ??= new Context()
    if (context.state === 'suspended') void context.resume()
    noise ??= noiseBuffer(context)
    const now = context.currentTime
    const master = context.createGain()
    master.gain.value = MASTER_GAIN * Math.min(1, Math.max(0, volume()))
    master.connect(context.destination)

    for (const part of RECIPES[name]) {
      const start = now + part.at
      const end = start + part.length
      const gain = context.createGain()
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.linearRampToValueAtTime(part.gain, start + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, end)
      gain.connect(master)
      if (part.kind === 'tone') {
        const oscillator = context.createOscillator()
        oscillator.type = part.wave
        oscillator.frequency.setValueAtTime(part.from, start)
        oscillator.frequency.exponentialRampToValueAtTime(part.to, end)
        oscillator.connect(gain)
        oscillator.start(start)
        oscillator.stop(end + 0.02)
      } else {
        const source = context.createBufferSource()
        source.buffer = noise
        const filter = context.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(part.from, start)
        filter.frequency.exponentialRampToValueAtTime(part.to, end)
        source.connect(filter)
        filter.connect(gain)
        source.start(start, 0, part.length + 0.02)
      }
    }
  }

  return {
    play(name) {
      if (soundOn() && (name !== 'ping' || pingOn())) {
        try {
          sound(name)
        } catch {
          // No audio is better than a crash.
        }
      }
      const pattern = HAPTICS[name]
      if (hapticsOn() && pattern !== undefined) {
        try {
          vibrate([...pattern])
        } catch {
          // Same: vibration is only an extra.
        }
      }
    },
  }
}

/** A player that does nothing, for tests. */
export function createSilentPlayer(): SoundPlayer & {
  readonly played: readonly SoundName[]
} {
  const played: SoundName[] = []
  return {
    played,
    play(name) {
      played.push(name)
    },
  }
}
