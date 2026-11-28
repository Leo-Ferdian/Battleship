import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { boardFromShips, isCompleteFleet } from './board'
import { randomFleet } from './placement'
import { createSeededRng } from './rng'

describe('randomFleet', () => {
  it('always returns a valid, complete fleet', () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const ships = randomFleet(createSeededRng(seed))
        const result = boardFromShips(ships)
        expect(result.ok).toBe(true)
        if (result.ok) expect(isCompleteFleet(result.board)).toBe(true)
      }),
    )
  })

  it('gives the same fleet for the same seed', () => {
    expect(randomFleet(createSeededRng(7))).toEqual(
      randomFleet(createSeededRng(7)),
    )
  })

  it('gives different fleets for different seeds', () => {
    expect(randomFleet(createSeededRng(1))).not.toEqual(
      randomFleet(createSeededRng(2)),
    )
  })

  it('works on a tight 5x5 board, retrying when it gets stuck', () => {
    for (let seed = 0; seed < 50; seed++) {
      const ships = randomFleet(createSeededRng(seed), 5)
      expect(boardFromShips(ships, 5).ok).toBe(true)
    }
  })

  it('throws when the fleet cannot fit', () => {
    expect(() => randomFleet(createSeededRng(1), 4)).toThrow()
  })
})
