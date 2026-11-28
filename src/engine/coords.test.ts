import { describe, expect, it } from 'vitest'
import { BOARD_SIZE } from './constants'
import {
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

  it('supports a custom board size', () => {
    expect(isInBounds({ row: 2, col: 2 }, 3)).toBe(true)
    expect(isInBounds({ row: 3, col: 0 }, 3)).toBe(false)
    expect(isInBounds({ row: 0, col: 3 }, 3)).toBe(false)
  })
})

describe('formatCoord', () => {
  it('writes the column as a letter and the row starting at 1', () => {
    expect(formatCoord({ row: 0, col: 0 })).toBe('A1')
    expect(formatCoord({ row: 4, col: 3 })).toBe('D5')
    expect(formatCoord({ row: 9, col: 9 })).toBe('J10')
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
    for (const text of [
      '',
      'A',
      '5',
      'K1',
      'A0',
      'A11',
      '5D',
      'AA1',
      'A1B',
      'A-1',
      'A 1',
    ]) {
      expect(parseCoord(text), `"${text}" should be invalid`).toBeNull()
    }
  })

  it('round-trips with formatCoord for every cell', () => {
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const coord = { row, col }
        expect(parseCoord(formatCoord(coord))).toEqual(coord)
      }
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
