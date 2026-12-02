import { describe, expect, it } from 'vitest'
import {
  ISLANDS,
  SWEEP_PERIOD_MS,
  angleOf,
  degreesPast,
  glow,
  islandPath,
  polar,
  rerollContact,
  ringTicks,
  sweepAngle,
  trailSlices,
} from './radarMath'

describe('sweepAngle', () => {
  it('turns clockwise from straight up, once per period', () => {
    expect(sweepAngle(0)).toBe(0)
    expect(sweepAngle(SWEEP_PERIOD_MS / 4)).toBe(90)
    expect(sweepAngle(SWEEP_PERIOD_MS / 2)).toBe(180)
    expect(sweepAngle(SWEEP_PERIOD_MS)).toBe(0)
    expect(sweepAngle(SWEEP_PERIOD_MS * 2.25)).toBe(90)
  })

  it('stays in range for odd input', () => {
    expect(sweepAngle(-1000)).toBeCloseTo(315, 5)
  })
})

describe('degreesPast', () => {
  it('is 0 at the target and grows as the sweep moves on', () => {
    expect(degreesPast(90, 90)).toBe(0)
    expect(degreesPast(100, 90)).toBe(10)
    expect(degreesPast(10, 350)).toBe(20) // across the top
    expect(degreesPast(80, 90)).toBe(350) // not reached yet
  })
})

describe('glow', () => {
  it('is full right after the sweep and falls towards the floor', () => {
    expect(glow(0, 0.3, 100)).toBe(1)
    expect(glow(100, 0.3, 100)).toBeLessThan(glow(50, 0.3, 100))
    expect(glow(360, 0.3, 100)).toBeGreaterThan(0.3)
    expect(glow(360, 0.3, 100)).toBeLessThan(0.35)
    expect(glow(360, 0, 55)).toBeLessThan(0.01)
  })
})

describe('polar and angleOf', () => {
  it('put 0 degrees straight up and 90 to the right', () => {
    expect(polar(0, 10).x).toBeCloseTo(0, 9)
    expect(polar(0, 10).y).toBeCloseTo(-10, 9)
    expect(polar(90, 10).x).toBeCloseTo(10, 9)
  })

  it('agree with each other', () => {
    for (const angle of [0, 33, 90, 181, 270, 359]) {
      const { x, y } = polar(angle, 40)
      expect(angleOf(x, y)).toBeCloseTo(angle, 6)
    }
  })
})

describe('islandPath', () => {
  const numbers = (d: string) => (d.match(/-?\d+\.\d/g) ?? []).map(Number)

  it('is a closed outline, the same every time for one seed', () => {
    const island = ISLANDS[0]!
    const d = islandPath(island)
    expect(d.startsWith('M')).toBe(true)
    expect(d.endsWith('Z')).toBe(true)
    expect(d.match(/C/g)).toHaveLength(9)
    expect(islandPath(island)).toBe(d)
  })

  it('differs between seeds', () => {
    expect(islandPath({ ...ISLANDS[0]!, seed: 1 })).not.toBe(
      islandPath({ ...ISLANDS[0]!, seed: 2 }),
    )
  })

  it('stays close to its circle', () => {
    for (const island of ISLANDS) {
      const values = numbers(islandPath(island))
      for (let i = 0; i < values.length; i += 2) {
        const dx = (values[i] ?? 0) - island.cx
        const dy = (values[i + 1] ?? 0) - island.cy
        expect(Math.hypot(dx, dy)).toBeLessThanOrEqual(island.radius * 1.4)
      }
    }
  })
})

describe('ISLANDS', () => {
  it('fit inside the outer ring and do not touch each other', () => {
    for (const island of ISLANDS) {
      expect(Math.hypot(island.cx, island.cy) + island.radius).toBeLessThan(92)
    }
    for (const a of ISLANDS) {
      for (const b of ISLANDS) {
        if (a === b) continue
        expect(Math.hypot(a.cx - b.cx, a.cy - b.cy)).toBeGreaterThan(
          a.radius + b.radius,
        )
      }
    }
  })
})

describe('rerollContact', () => {
  const sequence = (values: number[]) => {
    let i = 0
    return () => values[i++ % values.length] ?? 0
  }

  it('places the contact just ahead of the sweep so it never pops in lit', () => {
    for (const sweep of [0, 100, 250, 359]) {
      let seed = sweep + 1
      const random = () => {
        seed = (seed * 16807) % 2147483647
        return seed / 2147483647
      }
      for (let i = 0; i < 30; i++) {
        const contact = rerollContact(sweep, random)
        const past = degreesPast(sweep, contact.angle)
        expect(past).toBeGreaterThanOrEqual(200)
        expect(past).toBeLessThanOrEqual(350)
        expect(contact.radius).toBeGreaterThanOrEqual(16)
        expect(contact.radius).toBeLessThanOrEqual(86)
      }
    }
  })

  it('stays off the islands', () => {
    let seed = 5
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < 200; i++) {
      const contact = rerollContact(i % 360, random)
      const { x, y } = polar(contact.angle, contact.radius)
      for (const island of ISLANDS) {
        expect(Math.hypot(x - island.cx, y - island.cy)).toBeGreaterThanOrEqual(
          island.radius + 3,
        )
      }
    }
  })

  it('sometimes sits a round out', () => {
    expect(rerollContact(0, sequence([0.5, 0.5, 0.9])).active).toBe(false)
    expect(rerollContact(0, sequence([0.5, 0.5, 0.1])).active).toBe(true)
  })
})

describe('trailSlices and ringTicks', () => {
  it('make a trail that fades away', () => {
    const slices = trailSlices()
    expect(slices).toHaveLength(8)
    for (let i = 1; i < slices.length; i++) {
      expect(slices[i]!.opacity).toBeLessThan(slices[i - 1]!.opacity)
    }
  })

  it('draws 36 tick marks', () => {
    expect(ringTicks().match(/M/g)).toHaveLength(36)
  })
})
