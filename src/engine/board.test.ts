import { describe, expect, it } from 'vitest'
import {
  boardFromShips,
  canPlace,
  createBoard,
  createShip,
  isCompleteFleet,
  placeShip,
  removeShip,
  shipAt,
  shipCells,
} from './board'

describe('createShip and shipCells', () => {
  it('takes the length from the ship type', () => {
    expect(createShip('cruiser', { row: 0, col: 0 }, 'H').length).toBe(3)
  })

  it('lists horizontal cells to the right of the origin', () => {
    const ship = createShip('destroyer', { row: 2, col: 3 }, 'H')
    expect(shipCells(ship)).toEqual([
      { row: 2, col: 3 },
      { row: 2, col: 4 },
    ])
  })

  it('lists vertical cells below the origin', () => {
    const ship = createShip('destroyer', { row: 2, col: 3 }, 'V')
    expect(shipCells(ship)).toEqual([
      { row: 2, col: 3 },
      { row: 3, col: 3 },
    ])
  })
})

describe('canPlace and placeShip', () => {
  const start = createBoard()
  const carrier = createShip('carrier', { row: 0, col: 0 }, 'H')

  it('accepts a ship that fits', () => {
    expect(canPlace(start, carrier)).toBeNull()
    const result = placeShip(start, carrier)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.board.ships).toEqual([carrier])
  })

  it('does not change the original board', () => {
    placeShip(start, carrier)
    expect(start.ships).toEqual([])
  })

  it('accepts a ship that ends exactly on the edge', () => {
    expect(
      canPlace(start, createShip('carrier', { row: 0, col: 5 }, 'H')),
    ).toBeNull()
    expect(
      canPlace(start, createShip('carrier', { row: 5, col: 0 }, 'V')),
    ).toBeNull()
  })

  it('rejects ships that stick out of the board', () => {
    expect(
      canPlace(start, createShip('carrier', { row: 0, col: 6 }, 'H')),
    ).toBe('out-of-bounds')
    expect(
      canPlace(start, createShip('carrier', { row: 6, col: 0 }, 'V')),
    ).toBe('out-of-bounds')
    expect(
      canPlace(start, createShip('carrier', { row: -1, col: 0 }, 'H')),
    ).toBe('out-of-bounds')
  })

  it('rejects overlapping ships', () => {
    const board = placeShip(start, carrier)
    if (!board.ok) throw new Error('setup failed')
    const crossing = createShip('battleship', { row: 0, col: 2 }, 'V')
    expect(placeShip(board.board, crossing)).toEqual({
      ok: false,
      reason: 'overlap',
    })
  })

  it('allows ships that touch without overlapping', () => {
    const board = placeShip(start, carrier)
    if (!board.ok) throw new Error('setup failed')
    const next = createShip('battleship', { row: 1, col: 0 }, 'H')
    expect(canPlace(board.board, next)).toBeNull()
  })

  it('rejects a second ship of the same type', () => {
    const board = placeShip(start, carrier)
    if (!board.ok) throw new Error('setup failed')
    const again = createShip('carrier', { row: 5, col: 0 }, 'H')
    expect(canPlace(board.board, again)).toBe('duplicate-type')
  })

  it('reports duplicate-type before out-of-bounds', () => {
    const board = placeShip(start, carrier)
    if (!board.ok) throw new Error('setup failed')
    const bad = createShip('carrier', { row: 0, col: 9 }, 'H')
    expect(canPlace(board.board, bad)).toBe('duplicate-type')
  })
})

describe('removeShip', () => {
  it('removes a ship by type', () => {
    const placed = placeShip(
      createBoard(),
      createShip('cruiser', { row: 0, col: 0 }, 'H'),
    )
    if (!placed.ok) throw new Error('setup failed')
    expect(removeShip(placed.board, 'cruiser').ships).toEqual([])
  })
})

describe('shipAt', () => {
  it('finds the ship covering a cell', () => {
    const ship = createShip('cruiser', { row: 4, col: 4 }, 'V')
    const placed = placeShip(createBoard(), ship)
    if (!placed.ok) throw new Error('setup failed')
    expect(shipAt(placed.board, { row: 5, col: 4 })).toEqual(ship)
    expect(shipAt(placed.board, { row: 4, col: 5 })).toBeUndefined()
  })
})

describe('boardFromShips and isCompleteFleet', () => {
  const full = [
    createShip('carrier', { row: 0, col: 0 }, 'H'),
    createShip('battleship', { row: 1, col: 0 }, 'H'),
    createShip('cruiser', { row: 2, col: 0 }, 'H'),
    createShip('submarine', { row: 3, col: 0 }, 'H'),
    createShip('destroyer', { row: 4, col: 0 }, 'H'),
  ]

  it('builds a complete board from a valid fleet', () => {
    const result = boardFromShips(full)
    expect(result.ok).toBe(true)
    if (result.ok) expect(isCompleteFleet(result.board)).toBe(true)
  })

  it('stops at the first ship that does not fit', () => {
    const bad = [full[0]!, createShip('battleship', { row: 0, col: 1 }, 'V')]
    expect(boardFromShips(bad)).toEqual({ ok: false, reason: 'overlap' })
  })

  it('is incomplete when a ship is missing', () => {
    const result = boardFromShips(full.slice(0, 4))
    if (!result.ok) throw new Error('setup failed')
    expect(isCompleteFleet(result.board)).toBe(false)
  })
})
