/**
 * Every sound is a short list of parts, described as plain data. The player turns the parts
 * into Web Audio nodes. Nothing is loaded from a file, so there is nothing to download.
 */
export type SoundName =
  | 'lock'
  | 'launch'
  | 'hit'
  | 'miss'
  | 'sink'
  | 'win'
  | 'lose'
  | 'coin'
  | 'ping'
  | 'tick'
  | 'place'
  | 'key'
  | 'beep'
  | 'granted'
  | 'denied'

export type Part =
  | {
      kind: 'tone'
      wave: OscillatorType
      /** Start and end frequency in Hz; the pitch glides between them. */
      from: number
      to: number
      at: number
      length: number
      gain: number
    }
  | {
      kind: 'noise'
      /** Low-pass cutoff glide in Hz, for a rumble or a hiss. */
      from: number
      to: number
      at: number
      length: number
      gain: number
    }

/** Times are in seconds from the start of the sound. */
export const RECIPES: Readonly<Record<SoundName, readonly Part[]>> = {
  lock: [
    {
      kind: 'tone',
      wave: 'sine',
      from: 880,
      to: 1320,
      at: 0,
      length: 0.12,
      gain: 0.5,
    },
    {
      kind: 'tone',
      wave: 'sine',
      from: 1320,
      to: 1320,
      at: 0.16,
      length: 0.1,
      gain: 0.4,
    },
  ],
  launch: [
    { kind: 'noise', from: 2400, to: 300, at: 0, length: 0.6, gain: 0.35 },
    {
      kind: 'tone',
      wave: 'sawtooth',
      from: 220,
      to: 90,
      at: 0,
      length: 0.6,
      gain: 0.12,
    },
  ],
  hit: [
    { kind: 'noise', from: 1800, to: 120, at: 0, length: 0.55, gain: 0.7 },
    {
      kind: 'tone',
      wave: 'sine',
      from: 140,
      to: 40,
      at: 0,
      length: 0.5,
      gain: 0.8,
    },
  ],
  miss: [
    { kind: 'noise', from: 1200, to: 3000, at: 0, length: 0.5, gain: 0.25 },
    {
      kind: 'tone',
      wave: 'sine',
      from: 520,
      to: 260,
      at: 0.02,
      length: 0.4,
      gain: 0.25,
    },
  ],
  sink: [
    { kind: 'noise', from: 900, to: 80, at: 0, length: 1.8, gain: 0.5 },
    {
      kind: 'tone',
      wave: 'triangle',
      from: 330,
      to: 55,
      at: 0.1,
      length: 1.8,
      gain: 0.55,
    },
    {
      kind: 'tone',
      wave: 'sine',
      from: 1400,
      to: 1400,
      at: 0.9,
      length: 0.08,
      gain: 0.3,
    },
    {
      kind: 'tone',
      wave: 'sine',
      from: 1400,
      to: 1400,
      at: 1.2,
      length: 0.08,
      gain: 0.3,
    },
  ],
  win: [
    {
      kind: 'tone',
      wave: 'triangle',
      from: 392,
      to: 392,
      at: 0,
      length: 0.18,
      gain: 0.5,
    },
    {
      kind: 'tone',
      wave: 'triangle',
      from: 523,
      to: 523,
      at: 0.18,
      length: 0.18,
      gain: 0.5,
    },
    {
      kind: 'tone',
      wave: 'triangle',
      from: 659,
      to: 659,
      at: 0.36,
      length: 0.18,
      gain: 0.5,
    },
    {
      kind: 'tone',
      wave: 'triangle',
      from: 784,
      to: 784,
      at: 0.54,
      length: 0.6,
      gain: 0.55,
    },
  ],
  lose: [
    {
      kind: 'tone',
      wave: 'triangle',
      from: 330,
      to: 330,
      at: 0,
      length: 0.3,
      gain: 0.5,
    },
    {
      kind: 'tone',
      wave: 'triangle',
      from: 262,
      to: 262,
      at: 0.3,
      length: 0.3,
      gain: 0.5,
    },
    {
      kind: 'tone',
      wave: 'triangle',
      from: 196,
      to: 98,
      at: 0.6,
      length: 0.9,
      gain: 0.55,
    },
  ],
  coin: [
    {
      kind: 'tone',
      wave: 'sine',
      from: 1568,
      to: 1568,
      at: 0,
      length: 0.07,
      gain: 0.35,
    },
    {
      kind: 'tone',
      wave: 'sine',
      from: 2093,
      to: 2093,
      at: 0.09,
      length: 0.25,
      gain: 0.35,
    },
  ],
  // A soft radar ping, twice, the second fainter like an echo.
  ping: [
    {
      kind: 'tone',
      wave: 'sine',
      from: 1320,
      to: 990,
      at: 0,
      length: 0.45,
      gain: 0.16,
    },
    {
      kind: 'tone',
      wave: 'sine',
      from: 1320,
      to: 990,
      at: 0.28,
      length: 0.4,
      gain: 0.06,
    },
  ],
  // The terminal verdict: a key being struck, a line appearing, then the answer.
  key: [
    { kind: 'noise', from: 3500, to: 1800, at: 0, length: 0.03, gain: 0.3 },
    {
      kind: 'tone',
      wave: 'square',
      from: 1100,
      to: 900,
      at: 0,
      length: 0.02,
      gain: 0.07,
    },
  ],
  beep: [
    {
      kind: 'tone',
      wave: 'sine',
      from: 1000,
      to: 1000,
      at: 0,
      length: 0.09,
      gain: 0.22,
    },
  ],
  // Access granted: two rising chirps.
  granted: [
    {
      kind: 'tone',
      wave: 'square',
      from: 880,
      to: 880,
      at: 0,
      length: 0.09,
      gain: 0.1,
    },
    {
      kind: 'tone',
      wave: 'square',
      from: 1320,
      to: 1320,
      at: 0.12,
      length: 0.16,
      gain: 0.1,
    },
  ],
  // Access denied: one low buzz.
  denied: [
    {
      kind: 'tone',
      wave: 'sawtooth',
      from: 200,
      to: 150,
      at: 0,
      length: 0.4,
      gain: 0.16,
    },
    {
      kind: 'tone',
      wave: 'sine',
      from: 100,
      to: 80,
      at: 0,
      length: 0.4,
      gain: 0.3,
    },
  ],
  // A tiny dry click for choosing a cell or pressing a control.
  tick: [
    {
      kind: 'tone',
      wave: 'triangle',
      from: 1500,
      to: 900,
      at: 0,
      length: 0.045,
      gain: 0.3,
    },
  ],
  // A ship dropping onto the board: a short low thud and a click.
  place: [
    {
      kind: 'tone',
      wave: 'sine',
      from: 220,
      to: 110,
      at: 0,
      length: 0.14,
      gain: 0.55,
    },
    {
      kind: 'tone',
      wave: 'triangle',
      from: 1500,
      to: 900,
      at: 0.02,
      length: 0.04,
      gain: 0.25,
    },
  ],
}

/** Vibration patterns in milliseconds (vibrate, pause, vibrate...). */
export const HAPTICS: Readonly<Partial<Record<SoundName, readonly number[]>>> =
  {
    lock: [12],
    place: [18],
    hit: [70],
    sink: [90, 50, 160],
    win: [40, 60, 40, 60, 120],
    lose: [200],
  }
