import {
  SUNK_OPACITY,
  SUNK_SCALE,
  SUNK_TILT_DEG,
} from '../../../components/ShipSprite/sunkLook'
import { describe, expect, it } from 'vitest'
import {
  CELL,
  cellCenter,
  hitFrame,
  launchPoint,
  lockFrame,
  missFrame,
  missileFrame,
  sinkFrame,
} from './motion'

describe('motion', () => {
  it('finds the centre of a cell and the launch points', () => {
    expect(cellCenter({ row: 2, col: 3 })).toEqual({ x: 350, y: 250 })
    expect(launchPoint('player', 10).y).toBeGreaterThan(10 * CELL)
    expect(launchPoint('ai', 10).y).toBeLessThan(0)
    expect(launchPoint('ai', 10).x).toBe(500)
  })

  it('closes the reticle in and fades the crosshair in', () => {
    expect(lockFrame(0).radius).toBeGreaterThan(lockFrame(1).radius)
    expect(lockFrame(0).opacity).toBeCloseTo(0.3)
    expect(lockFrame(1).opacity).toBeCloseTo(1)
  })

  it('flies the missile from the launcher to the target, speeding up', () => {
    const from = { x: 500, y: 1065 }
    const to = { x: 150, y: 250 }
    expect(missileFrame(0, from, to).position).toEqual(from)
    expect(missileFrame(1, from, to).position).toEqual(to)
    // Quadratic ease: at half time it has covered a quarter of the way.
    expect(missileFrame(0.5, from, to).position.y).toBeCloseTo(
      from.y + (to.y - from.y) * 0.25,
    )
    // Flying straight up means a heading of 0 degrees.
    expect(
      missileFrame(0.5, { x: 0, y: 10 }, { x: 0, y: 0 }).heading,
    ).toBeCloseTo(0)
  })

  it('bursts at a hit and is gone at the end', () => {
    expect(hitFrame(0.5).sparks).toHaveLength(8)
    expect(hitFrame(1).flash.opacity).toBe(0)
    expect(hitFrame(1).jitter).toEqual({ x: 0, y: 0 })
    expect(hitFrame(0.3)).toEqual(hitFrame(0.3))
  })

  it('spreads three rings for a miss, one after another', () => {
    const rings = missFrame(0.3)
    expect(rings).toHaveLength(3)
    expect(rings[0]?.radius).toBeGreaterThan(rings[2]?.radius ?? 0)
    expect(missFrame(1).every((ring) => ring.opacity === 0)).toBe(true)
  })

  it('turns the ship red and sinks it, ending tipped over and dimmed', () => {
    const start = sinkFrame(0)
    expect(start.intact).toBe(1)
    expect(start.sunk).toBe(0)
    const middle = sinkFrame(0.6)
    expect(middle.tilt).toBeLessThan(0)
    expect(middle.scale).toBeLessThan(1)
    expect(sinkFrame(0.7).pulse).toBeNull()
    const end = sinkFrame(1)
    expect(end.intact).toBe(0)
    expect(end.sunk).toBeCloseTo(SUNK_OPACITY)
    expect(end.tilt).toBeCloseTo(SUNK_TILT_DEG)
    expect(end.scale).toBeCloseTo(SUNK_SCALE)
    expect(end.bubbles).toHaveLength(7)
    expect(end.bubbles.every((bubble) => bubble.opacity === 0)).toBe(true)
  })
})
