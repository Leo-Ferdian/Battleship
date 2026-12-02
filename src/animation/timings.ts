/** How long the computer "thinks" before it fires, picked at random in this range. */
export const AI_THINK_MIN_MS = 600
export const AI_THINK_MAX_MS = 1200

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
  coin: 1200,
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

/**
 * Short stand-in durations used until the real animations exist (step M7). They keep the
 * game readable: long enough to follow, short enough not to feel stuck.
 */
export const PLACEHOLDER_EFFECT_MS = {
  lock: 200,
  missile: 300,
  hit: 300,
  miss: 300,
  sink: 700,
  banner: 700,
  coin: 1200,
} as const
