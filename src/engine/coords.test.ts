import { describe, expect, it } from 'vitest'
import { BOARD_SIZE } from './constants'
import {
  allCoords,
  coordKey,
  formatCoord,
  isInBounds,
  neighbors,
  parseCoord,
  sameCoord,
} from './coords'

describe('sameCoord', () => {
  it('compares row and column', () => {
    expect(sameCoord({ row: 1, col: 2 }, { row: 1, col: 2 })).toBe(true)
    expect(sameCoord({ row: 1, col: 2 }, { row: 2, col: 1 })).toBe(false)
  })
})

describe('coordKey', () => {
  it('gives the same key only for the same cell', () => {
    expect(coordKey({ row: 4, col: 3 })).toBe('4,3')
    expect(coordKey({ row: 4, col: 3 })).not.toBe(coordKey({ row: 3, col: 4 }))
  })
})

describe('isInBounds', () => {
  it('accepts all four corners of the default board', () => {
    expect(isInBounds({ row: 0, col: 0 })).toBe(true)
    expect(isInBounds({ row: 0, col: 9 })).toBe(true)
    expect(isInBounds({ row: 9, col: 0 })).toBe(true)
    expect(isInBounds({ row: 9, col: 9 })).toBe(true)
  })

  it('rejects cells just outside the board', () => {
    expect(isInBounds({ row: -1, col: 0 })).toBe(false)
    expect(isInBounds({ row: 0, col: -1 })).toBe(false)
    expect(isInBounds({ row: 10, col: 0 })).toBe(false)
    expect(isInBounds({ row: 0, col: 10 })).toBe(false)
  })

  it('rejects fractions and NaN', () => {
    expect(isInBounds({ row: 1.5, col: 0 })).toBe(false)
    expect(isInBounds({ row: 0, col: 2.2 })).toBe(false)
    expect(isInBounds({ row: Number.NaN, col: 0 })).toBe(false)
  })

  it('supports a custom board size', () => {
    expect(isInBounds({ row: 2, col: 2 }, 3)).toBe(true)
    expect(isInBounds({ row: 3, col: 0 }, 3)).toBe(false)
    expect(isInBounds({ row: 0, col: 3 }, 3)).toBe(false)
  })
})

describe('allCoords', () => {
  it('lists every cell once, row by row', () => {
    const cells = allCoords()
    expect(cells).toHaveLength(BOARD_SIZE * BOARD_SIZE)
    expect(new Set(cells.map(coordKey)).size).toBe(BOARD_SIZE * BOARD_SIZE)
    expect(cells[0]).toEqual({ row: 0, col: 0 })
    expect(cells[1]).toEqual({ row: 0, col: 1 })
    expect(cells[cells.length - 1]).toEqual({ row: 9, col: 9 })
  })

  it('supports a custom board size', () => {
    expect(allCoords(3)).toHaveLength(9)
  })
})

describe('formatCoord', () => {
  it('writes the column as a letter and the row starting at 1', () => {
    expect(formatCoord({ row: 0, col: 0 })).toBe('A1')
    expect(formatCoord({ row: 4, col: 3 })).toBe('D5')
    expect(formatCoord({ row: 9, col: 9 })).toBe('J10')
  })

  it('throws a RangeError for cells outside the board', () => {
    expect(() => formatCoord({ row: 0, col: 10 })).toThrow(RangeError)
    expect(() => formatCoord({ row: 0, col: -1 })).toThrow(RangeError)
    expect(() => formatCoord({ row: 10, col: 0 })).toThrow(RangeError)
  })
})

describe('parseCoord', () => {
  it('reads valid cells', () => {
    expect(parseCoord('A1')).toEqual({ row: 0, col: 0 })
    expect(parseCoord('D5')).toEqual({ row: 4, col: 3 })
    expect(parseCoord('J10')).toEqual({ row: 9, col: 9 })
  })

  it('accepts lowercase and surrounding spaces', () => {
    expect(parseCoord('d5')).toEqual({ row: 4, col: 3 })
    expect(parseCoord('  j10 ')).toEqual({ row: 9, col: 9 })
  })

  it('returns null for invalid input', () => {
    const invalid = ['', 'A', '5', 'K1', 'A0', 'A11', '5D', 'AA1', 'A1B']
    for (const text of [...invalid, 'A-1', 'A 1', 'A01', 'A1.0']) {
      expect(parseCoord(text), `"${text}" should be invalid`).toBeNull()
    }
  })

  it('round-trips with formatCoord for every cell', () => {
    for (const coord of allCoords()) {
      expect(parseCoord(formatCoord(coord))).toEqual(coord)
    }
  })
})

describe('neighbors', () => {
  it('returns four cells in the order up, down, left, right', () => {
    expect(neighbors({ row: 4, col: 4 })).toEqual([
      { row: 3, col: 4 },
      { row: 5, col: 4 },
      { row: 4, col: 3 },
      { row: 4, col: 5 },
    ])
  })

  it('drops cells outside the board at the corners', () => {
    expect(neighbors({ row: 0, col: 0 })).toEqual([
      { row: 1, col: 0 },
      { row: 0, col: 1 },
    ])
    expect(neighbors({ row: 9, col: 9 })).toEqual([
      { row: 8, col: 9 },
      { row: 9, col: 8 },
    ])
  })

  it('drops one cell at an edge', () => {
    expect(neighbors({ row: 0, col: 5 })).toEqual([
      { row: 1, col: 5 },
      { row: 0, col: 4 },
      { row: 0, col: 6 },
    ])
  })

  it('respects a custom board size', () => {
    expect(neighbors({ row: 2, col: 2 }, 3)).toEqual([
      { row: 1, col: 2 },
      { row: 2, col: 1 },
    ])
  })
})
