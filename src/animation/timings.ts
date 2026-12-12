/** How long the computer "thinks" before it fires, picked at random in this range. */
export const AI_THINK_MIN_MS = 600
export const AI_THINK_MAX_MS = 1200

/** After the last ship sinks, the verdict stays on the board this long. */
export const VERDICT_MS = 3000

/** Pause between one side's turn and the other's. */
export const HANDOFF_MS = 400

/** All motion durations in milliseconds. The CSS tokens `--dur-*` are copied from here. */
export const MOTION_MS = {
  viewSwitch: 350,
  lock: 450,
  missile: 650,
  hit: 700,
  miss: 800,
  sink: 2300,
  banner: 1900,
  /** The coin spinning. */
  coin: 1200,
  /** The result stays on screen this long after the coin lands, then the game begins. */
  coinHold: 2000,
  aiMin: AI_THINK_MIN_MS,
  aiMax: AI_THINK_MAX_MS,
} as const

/** Anything with a `setProperty`, such as `document.documentElement.style`. */
export interface StyleTarget {
  setProperty(name: string, value: string): void
}

/** Turn `viewSwitch` into `--dur-view-switch`. */
function tokenName(key: string): string {
  return `--dur-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`
}

/** Copy every duration into CSS custom properties, so CSS and JavaScript share one set of numbers. */
export function applyMotionTokens(target: StyleTarget): void {
  for (const [key, ms] of Object.entries(MOTION_MS)) {
    target.setProperty(tokenName(key), `${ms}ms`)
  }
}

/** How long each effect plays, taken from the motion durations above. */
export const EFFECT_MS = {
  lock: MOTION_MS.lock,
  missile: MOTION_MS.missile,
  hit: MOTION_MS.hit,
  miss: MOTION_MS.miss,
  sink: MOTION_MS.sink,
  banner: MOTION_MS.banner,
  coin: MOTION_MS.coin + MOTION_MS.coinHold,
} as const

/** With reduced motion the effects are replaced by a short colour change under this length. */
export const REDUCED_FLASH_MS = 120
