/**
 * The choreography of the battle effects, as pure functions of progress. Ported from the
 * approved prototype (prototype-ships-animations.html), where one cell is 34 units; here one
 * cell is CELL units, so the numbers below are the prototype's numbers scaled by K.
 */
export const CELL = 100
const K = CELL / 34

export interface Point {
  x: number
  y: number
}

/** Keep a value between 0 and 1. */
export const clamp01 = (value: number): number =>
  Math.min(1, Math.max(0, value))

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

/** Centre of a cell, in board units. */
export function cellCenter(coord: { row: number; col: number }): Point {
  return { x: (coord.col + 0.5) * CELL, y: (coord.row + 0.5) * CELL }
}

/** Where a missile starts: below the board for the player, above it for the computer. */
export function launchPoint(by: 'player' | 'ai', boardCells: number): Point {
  const span = boardCells * CELL
  return {
    x: span / 2,
    y: by === 'player' ? span + 0.65 * CELL : -0.65 * CELL,
  }
}

/** Lock: a circle closing in on the cell while the crosshair fades in. */
export function lockFrame(p: number) {
  return { radius: (24 - 14 * p) * K, arm: 14 * K, opacity: 0.3 + 0.7 * p }
}

/** Missile: a straight line to the target, speeding up. The trail runs from the launcher. */
export function missileFrame(p: number, from: Point, to: Point) {
  const e = p * p
  const position = { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e) }
  const heading =
    (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI + 90
  return { position, heading, trailFrom: from }
}

/** A repeatable stand-in for Math.random, so a frame always looks the same. */
export function noise(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** Hit: a flash, a shock ring and eight sparks. `jitter` is how far the ship shakes. */
export function hitFrame(p: number) {
  const out = 1 - p
  const reach = 0.2 + 0.7 * p
  return {
    flash: {
      radius: 0.7 * CELL * Math.sin((clamp01(1.6 * p) * Math.PI) / 2),
      opacity: out,
    },
    ring: { radius: 1.1 * CELL * p, width: (3 * out + 0.3) * K, opacity: out },
    sparks: Array.from({ length: 8 }, (_, i) => {
      const angle = (i * Math.PI) / 4 + 0.3
      const near = reach * CELL
      const far = near + 0.25 * out * CELL
      return {
        from: { x: Math.cos(angle) * near, y: Math.sin(angle) * near },
        to: { x: Math.cos(angle) * far, y: Math.sin(angle) * far },
      }
    }),
    width: 2 * K,
    jitter: {
      x: (noise(p * 60) - 0.5) * 2 * out * 2.5 * K,
      y: (noise(p * 60 + 9) - 0.5) * 2 * out * 2.5 * K,
    },
  }
}

/** Miss: three rings spreading out one after another. */
export function missFrame(p: number) {
  return [0, 1, 2].map((i) => {
    const u = clamp01((p - i * 0.18) / 0.64)
    return { radius: 0.8 * CELL * u, opacity: (1 - u) * 0.9 }
  })
}

export interface Bubble {
  /** Position inside the ship, as a share of its length and a share of one cell. */
  along: number
  across: number
  radius: number
  delay: number
}

/** Seven bubbles at fixed spots (all done by the end), so a ship sinks the same way each time. */
export const BUBBLES: readonly Bubble[] = Array.from({ length: 7 }, (_, i) => ({
  along: noise(i + 1),
  across: noise(i + 21) - 0.5,
  radius: (1.5 + noise(i + 41) * 2) * K,
  delay: noise(i + 61) * 0.2,
}))

/**
 * Sink: the ship turns red, tilts and shrinks while a ring pulses and bubbles rise. In the
 * last 12% it settles back, so it ends exactly like the dimmed sunk ship drawn by the board.
 */
export function sinkFrame(t: number, finalOpacity: number) {
  const p1 = clamp01(t / 0.25)
  const p2 = clamp01((t - 0.25) / 0.6)
  const ez = p2 * p2 * (3 - 2 * p2)
  const settle = clamp01((t - 0.88) / 0.12)
  const q = (t / 0.3) % 1
  return {
    intact: 1 - p1 > 0 ? (1 - p1) * (1 - settle) : 0,
    sunk: lerp(p1 * (1 - 0.7 * p2), finalOpacity, settle),
    tilt: -8 * ez * (1 - settle),
    scale: 1 - 0.14 * ez * (1 - settle),
    pulse: t < 0.6 ? { radius: 1.3 * CELL * q, opacity: 1 - q } : null,
    bubbles: BUBBLES.map((bubble) => {
      const u = clamp01((t - 0.2 - bubble.delay) / 0.6)
      return { ...bubble, rise: 22 * K * u, opacity: (1 - u) * 0.9, u }
    }),
  }
}
