import { describe, expect, it } from 'vitest'
import { createBoard } from './board'
import { huntTargetStrategy } from './ai'
import { allCoords, coordKey } from './coords'
import { randomFleet } from './placement'
import { createSeededRng } from './rng'
import { remainingShips, resolveShot } from './shooting'
import type { AiView, Coord, ShotRecord } from './types'

let turn = 0
function miss(row: number, col: number): ShotRecord {
  return { by: 'ai', coord: { row, col }, outcome: 'miss', turn: ++turn }
}
function hit(row: number, col: number): ShotRecord {
  return { by: 'ai', coord: { row, col }, outcome: 'hit', turn: ++turn }
}
function sunk(row: number, col: number, cells: Coord[]): ShotRecord {
  return {
    by: 'ai',
    coord: { row, col },
    outcome: 'sunk',
    turn: ++turn,
    sunk: { type: 'destroyer', cells },
  }
}
function view(shots: ShotRecord[]): AiView {
  return { size: 10, shots, remainingLengths: [5, 4, 3, 3, 2] }
}
function keys(cells: Coord[]): string[] {
  return cells.map(coordKey).sort()
}

/** Run the strategy many times with different seeds and collect what it picks. */
function picks(v: AiView): Set<string> {
  const chosen = new Set<string>()
  for (let seed = 0; seed < 60; seed++) {
    chosen.add(coordKey(huntTargetStrategy(v, createSeededRng(seed))))
  }
  return chosen
}

describe('huntTargetStrategy: hunting', () => {
  it('shoots only checkerboard cells when nothing is known', () => {
    for (const key of picks(view([]))) {
      const [row, col] = key.split(',').map(Number)
      expect((row! + col!) % 2).toBe(0)
    }
  })

  it('never repeats a shot', () => {
    const shots = allCoords()
      .filter((c) => (c.row + c.col) % 2 === 0 && c.row !== 0)
      .map((c) => miss(c.row, c.col))
    for (const key of picks(view(shots))) {
      expect(shots.some((s) => coordKey(s.coord) === key)).toBe(false)
    }
  })

  it('falls back to the other cells once the checkerboard is used up', () => {
    const shots = allCoords()
      .filter((c) => (c.row + c.col) % 2 === 0)
      .map((c) => miss(c.row, c.col))
    for (const key of picks(view(shots))) {
      const [row, col] = key.split(',').map(Number)
      expect((row! + col!) % 2).toBe(1)
    }
  })

  it('skips cells where no ship can fit any more', () => {
    // (0,0) is boxed in by misses at (0,1) and (1,0).
    const v = view([miss(0, 1), miss(1, 0)])
    expect(picks(v).has('0,0')).toBe(false)
  })

  it('accepts a cell that only fits vertically', () => {
    const shots = allCoords()
      .filter((c) => !(c.col === 0 && c.row < 2))
      .map((c) => miss(c.row, c.col))
    const v: AiView = { size: 10, shots, remainingLengths: [2] }
    expect([...picks(v)]).toEqual(['0,0'])
  })

  it('throws when every cell has been shot', () => {
    const shots = allCoords().map((c) => miss(c.row, c.col))
    expect(() => huntTargetStrategy(view(shots), createSeededRng(1))).toThrow()
  })
})

describe('huntTargetStrategy: targeting', () => {
  it('tries a neighbor after a single hit', () => {
    expect([...picks(view([hit(5, 5)]))].sort()).toEqual(
      keys([
        { row: 4, col: 5 },
        { row: 6, col: 5 },
        { row: 5, col: 4 },
        { row: 5, col: 6 },
      ]),
    )
  })

  it('skips neighbors that were already shot', () => {
    const v = view([hit(5, 5), miss(4, 5), miss(6, 5), miss(5, 4)])
    expect([...picks(v)]).toEqual(['5,6'])
  })

  it('follows the line once two hits are side by side', () => {
    expect([...picks(view([hit(5, 5), hit(5, 6)]))].sort()).toEqual([
      '5,4',
      '5,7',
    ])
    expect([...picks(view([hit(5, 5), hit(6, 5)]))].sort()).toEqual([
      '4,5',
      '7,5',
    ])
  })

  it('keeps going along a longer line', () => {
    expect([...picks(view([hit(5, 3), hit(5, 4), hit(5, 5)]))].sort()).toEqual([
      '5,2',
      '5,6',
    ])
  })

  it('uses the open end when the other end is a miss', () => {
    expect([...picks(view([hit(5, 5), hit(5, 6), miss(5, 4)]))]).toEqual([
      '5,7',
    ])
  })

  it('does not run off the board at an edge', () => {
    expect([...picks(view([hit(5, 8), hit(5, 9)]))]).toEqual(['5,7'])
  })

  it('goes back to hunting when both ends of the line are blocked', () => {
    const v = view([hit(5, 5), hit(5, 6), miss(5, 4), miss(5, 7)])
    // Neighbors above and below the hits are still worth trying.
    expect([...picks(v)].sort()).toEqual(['4,5', '4,6', '6,5', '6,6'])
  })

  it('ignores hits that belong to a sunk ship', () => {
    const cells = [
      { row: 5, col: 5 },
      { row: 5, col: 6 },
    ]
    const v = view([hit(5, 5), sunk(5, 6, cells)])
    for (const key of picks(v)) {
      const [row, col] = key.split(',').map(Number)
      expect((row! + col!) % 2).toBe(0)
      expect(cells.some((c) => coordKey(c) === key)).toBe(false)
    }
  })

  it('hunts when a hit has no open neighbors left', () => {
    const v = view([hit(0, 0), miss(1, 0), miss(0, 1)])
    for (const key of picks(v)) {
      expect(['0,0', '1,0', '0,1']).not.toContain(key)
    }
  })

  it('gives the same answer for the same seed', () => {
    const v = view([hit(5, 5)])
    expect(huntTargetStrategy(v, createSeededRng(9))).toEqual(
      huntTargetStrategy(v, createSeededRng(9)),
    )
  })
})

describe('huntTargetStrategy: whole games', () => {
  it('sinks random fleets without repeats and in far fewer than 100 shots', () => {
    const totals: number[] = []
    for (let seed = 0; seed < 100; seed++) {
      const rng = createSeededRng(seed)
      let board = { ...createBoard(), ships: randomFleet(rng) }
      let shots = 0
      while (remainingShips(board).length > 0) {
        const v: AiView = {
          size: board.size,
          shots: board.incoming,
          remainingLengths: remainingShips(board).map((s) => s.length),
        }
        const result = resolveShot(
          board,
          huntTargetStrategy(v, rng),
          'ai',
          ++shots,
        )
        if (!result.ok) throw new Error(`bad shot: ${result.reason}`)
        board = result.board
      }
      expect(shots).toBeLessThanOrEqual(100)
      totals.push(shots)
    }
    const average = totals.reduce((a, b) => a + b, 0) / totals.length
    // Random shooting needs about 95 shots on average; hunt/target needs around 65.
    expect(average).toBeLessThan(75)
  })
})
