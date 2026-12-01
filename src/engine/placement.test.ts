import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { boardFromShips, isCompleteFleet } from './board'
import { createShip } from './board'
import { nextShipToPlace, previewPlacement, randomFleet } from './placement'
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

describe('previewPlacement', () => {
  const carrier = createShip('carrier', { row: 0, col: 0 }, 'H')

  it('says a free spot is fine, and returns the ship it would place', () => {
    const preview = previewPlacement([], 'cruiser', { row: 4, col: 3 }, 'V')
    expect(preview.error).toBeNull()
    expect(preview.ship).toEqual(createShip('cruiser', { row: 4, col: 3 }, 'V'))
  })

  it('reports a ship that would stick out of the board', () => {
    expect(previewPlacement([], 'carrier', { row: 0, col: 7 }, 'H').error).toBe(
      'out-of-bounds',
    )
    expect(previewPlacement([], 'carrier', { row: 8, col: 0 }, 'V').error).toBe(
      'out-of-bounds',
    )
  })

  it('reports an overlap with a ship already on the board', () => {
    expect(
      previewPlacement([carrier], 'battleship', { row: 0, col: 2 }, 'V').error,
    ).toBe('overlap')
  })

  it('allows touching ships', () => {
    expect(
      previewPlacement([carrier], 'battleship', { row: 1, col: 0 }, 'H').error,
    ).toBeNull()
  })

  it('reports a type that is already on the board', () => {
    expect(
      previewPlacement([carrier], 'carrier', { row: 5, col: 0 }, 'H').error,
    ).toBe('duplicate-type')
  })

  it('does not share the caller coordinate or change the list', () => {
    const origin = { row: 2, col: 2 }
    const ships = [carrier]
    const preview = previewPlacement(ships, 'destroyer', origin, 'H')
    expect(preview.ship.origin).not.toBe(origin)
    expect(ships).toEqual([carrier])
  })

  it('works on a custom board size', () => {
    expect(
      previewPlacement([], 'destroyer', { row: 0, col: 4 }, 'H', 5).error,
    ).toBe('out-of-bounds')
  })
})

describe('nextShipToPlace', () => {
  it('goes through the fleet largest first, skipping what is placed', () => {
    expect(nextShipToPlace([])).toBe('carrier')
    const carrier = createShip('carrier', { row: 0, col: 0 }, 'H')
    const cruiser = createShip('cruiser', { row: 2, col: 0 }, 'H')
    expect(nextShipToPlace([carrier])).toBe('battleship')
    expect(nextShipToPlace([carrier, cruiser])).toBe('battleship')
  })

  it('returns null when the whole fleet is placed', () => {
    expect(nextShipToPlace(randomFleet(createSeededRng(3)))).toBeNull()
  })
})
