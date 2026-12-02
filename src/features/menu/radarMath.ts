import { createSeededRng } from '../../engine'

/** One turn of the radar sweep. */
export const SWEEP_PERIOD_MS = 8000

/** Where the sweep points, in degrees clockwise from straight up (0 to under 360). */
export function sweepAngle(timeMs: number, periodMs = SWEEP_PERIOD_MS): number {
  return ((((timeMs % periodMs) + periodMs) % periodMs) / periodMs) * 360
}

/** How many degrees the sweep has turned past `target`: 0 right after it passes, up to 360. */
export function degreesPast(sweep: number, target: number): number {
  return (((sweep - target) % 360) + 360) % 360
}

/**
 * How lit something is: full right after the sweep passes, fading towards `floor`.
 * `falloff` is how many degrees it takes to fade to about a third of the way down.
 */
export function glow(past: number, floor: number, falloff: number): number {
  return floor + (1 - floor) * Math.exp(-past / falloff)
}

/** A point on the radar from an angle (clockwise from up) and a distance from the centre. */
export function polar(angle: number, radius: number): { x: number; y: number } {
  const rad = (angle * Math.PI) / 180
  return { x: radius * Math.sin(rad), y: -radius * Math.cos(rad) }
}

/** The angle (clockwise from up) of a point seen from the centre. */
export function angleOf(x: number, y: number): number {
  return ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360
}

export interface Island {
  cx: number
  cy: number
  radius: number
  seed: number
}

/** Islands of the menu radar. Fixed, so the picture is the same every time. */
export const ISLANDS: readonly Island[] = [
  { cx: -52, cy: -34, radius: 22, seed: 3 },
  { cx: 46, cy: -52, radius: 16, seed: 11 },
  { cx: 38, cy: 34, radius: 26, seed: 7 },
  { cx: -48, cy: 46, radius: 15, seed: 19 },
  { cx: -20, cy: 64, radius: 7, seed: 23 },
  { cx: 66, cy: 4, radius: 8, seed: 29 },
]

const f = (n: number): string => n.toFixed(1)

/**
 * A closed, smooth, lumpy outline around (cx, cy): an island. The same seed always gives the
 * same shape. Points sit at uneven distances, joined with Catmull-Rom curves.
 */
export function islandPath(island: Island, points = 9): string {
  const rng = createSeededRng(island.seed)
  const pts = Array.from({ length: points }, (_, i) => {
    const angle = (i / points) * Math.PI * 2
    const r = island.radius * (0.62 + 0.38 * rng.next())
    return {
      x: island.cx + r * Math.cos(angle),
      y: island.cy + r * Math.sin(angle),
    }
  })
  const at = (i: number) => pts[((i % points) + points) % points] ?? pts[0]!
  let d = `M${f(at(0).x)} ${f(at(0).y)}`
  for (let i = 0; i < points; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    d +=
      ` C${f(p1.x + (p2.x - p0.x) / 6)} ${f(p1.y + (p2.y - p0.y) / 6)}` +
      ` ${f(p2.x - (p3.x - p1.x) / 6)} ${f(p2.y - (p3.y - p1.y) / 6)}` +
      ` ${f(p2.x)} ${f(p2.y)}`
  }
  return `${d}Z`
}

export interface Contact {
  angle: number
  radius: number
  /** Some contacts sit a round out, so they do not appear on a rhythm. */
  active: boolean
}

const OUTER_RADIUS = 86
const INNER_RADIUS = 16

/**
 * A new random contact, placed just ahead of the sweep (between 10 and 160 degrees), so it
 * appears the moment the sweep reaches it and never pops in already lit. It stays off the
 * islands.
 */
export function rerollContact(
  sweep: number,
  random: () => number,
  islands: readonly Island[] = ISLANDS,
): Contact {
  let angle = 0
  let radius = 0
  for (let attempt = 0; attempt < 12; attempt++) {
    angle = (sweep + 10 + random() * 150) % 360
    radius = INNER_RADIUS + random() * (OUTER_RADIUS - INNER_RADIUS)
    const { x, y } = polar(angle, radius)
    const onIsland = islands.some(
      (island) => Math.hypot(x - island.cx, y - island.cy) < island.radius + 3,
    )
    if (!onIsland) break
  }
  return { angle, radius, active: random() < 0.7 }
}

/** The fading wedge behind the sweep line: thin slices, each fainter than the one before. */
export function trailSlices(
  count = 8,
  sliceDegrees = 4,
  radius = 90,
): { d: string; opacity: number }[] {
  return Array.from({ length: count }, (_, k) => {
    const from = polar(-k * sliceDegrees, radius)
    const to = polar(-(k + 1) * sliceDegrees, radius)
    return {
      d: `M0 0L${f(from.x)} ${f(from.y)}A${radius} ${radius} 0 0 0 ${f(to.x)} ${f(to.y)}Z`,
      opacity: 0.22 * (1 - k / count),
    }
  })
}

/** Short marks around the outer ring, a longer one every 30 degrees. */
export function ringTicks(radius = 90): string {
  let d = ''
  for (let deg = 0; deg < 360; deg += 10) {
    const long = deg % 30 === 0
    const a = polar(deg, radius)
    const b = polar(deg, radius + (long ? 4 : 2))
    d += `M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`
  }
  return d
}
