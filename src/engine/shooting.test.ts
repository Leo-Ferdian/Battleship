import { describe, expect, it } from 'vitest'
import { createBoard, createShip, placeShip } from './board'
import {
  isFleetSunk,
  isShipSunk,
  remainingShips,
  resolveShot,
  shotAt,
} from './shooting'
import type { Board } from './types'

function boardWithDestroyer(): Board {
  const placed = placeShip(
    createBoard(),
    createShip('destroyer', { row: 0, col: 0 }, 'H'),
  )
  if (!placed.ok) throw new Error('setup failed')
  return placed.board
}

function fire(board: Board, row: number, col: number, turn: number): Board {
  const result = resolveShot(board, { row, col }, 'ai', turn)
  if (!result.ok) throw new Error(`shot failed: ${result.reason}`)
  return result.board
}

describe('resolveShot', () => {
  it('reports a miss on open water', () => {
    const result = resolveShot(
      boardWithDestroyer(),
      { row: 5, col: 5 },
      'ai',
      1,
    )
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.record).toEqual({
        by: 'ai',
        coord: { row: 5, col: 5 },
        outcome: 'miss',
        turn: 1,
      })
    }
  })

  it('reports a hit without sinking', () => {
    const result = resolveShot(
      boardWithDestroyer(),
      { row: 0, col: 0 },
      'ai',
      1,
    )
    if (!result.ok) throw new Error('shot failed')
    expect(result.record.outcome).toBe('hit')
    expect(result.record.sunk).toBeUndefined()
  })

  it('reports the ship and its cells when the last cell is hit', () => {
    const board = fire(boardWithDestroyer(), 0, 0, 1)
    const result = resolveShot(board, { row: 0, col: 1 }, 'ai', 2)
    if (!result.ok) throw new Error('shot failed')
    expect(result.record.outcome).toBe('sunk')
    expect(result.record.sunk).toEqual({
      type: 'destroyer',
      cells: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
      ],
    })
  })

  it('rejects shots outside the board', () => {
    expect(
      resolveShot(boardWithDestroyer(), { row: 10, col: 0 }, 'ai', 1),
    ).toEqual({
      ok: false,
      reason: 'out-of-bounds',
    })
  })

  it('rejects a second shot at the same cell', () => {
    const board = fire(boardWithDestroyer(), 3, 3, 1)
    expect(resolveShot(board, { row: 3, col: 3 }, 'ai', 2)).toEqual({
      ok: false,
      reason: 'already-shot',
    })
  })

  it('does not change the original board or share the caller coordinate', () => {
    const board = boardWithDestroyer()
    const coord = { row: 5, col: 5 }
    const result = resolveShot(board, coord, 'ai', 1)
    expect(board.incoming).toEqual([])
    if (!result.ok) throw new Error('shot failed')
    expect(result.record.coord).not.toBe(coord)
  })
})

describe('shotAt, isShipSunk, remainingShips, isFleetSunk', () => {
  it('finds earlier shots', () => {
    const board = fire(boardWithDestroyer(), 4, 4, 1)
    expect(shotAt(board, { row: 4, col: 4 })?.outcome).toBe('miss')
    expect(shotAt(board, { row: 4, col: 5 })).toBeUndefined()
  })

  it('tracks sinking through to the end of the fleet', () => {
    let board = boardWithDestroyer()
    const ship = board.ships[0]!
    expect(isShipSunk(board, ship)).toBe(false)
    expect(remainingShips(board)).toHaveLength(1)
    expect(isFleetSunk(board)).toBe(false)

    board = fire(board, 0, 0, 1)
    expect(isFleetSunk(board)).toBe(false)
    board = fire(board, 0, 1, 2)
    expect(isShipSunk(board, ship)).toBe(true)
    expect(remainingShips(board)).toHaveLength(0)
    expect(isFleetSunk(board)).toBe(true)
  })

  it('does not call an empty board sunk', () => {
    expect(isFleetSunk(createBoard())).toBe(false)
  })
})
