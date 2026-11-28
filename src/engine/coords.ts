import { BOARD_SIZE } from './constants'
import type { Coord } from './types'

/** Column letters for the standard 10x10 board. Column 0 is "A", column 9 is "J". */
export const COLUMN_LETTERS = 'ABCDEFGHIJ'

/** Matches "A1" to "J10": one column letter, then a row number from 1 to 10. */
const COORD_PATTERN = /^([A-J])([1-9]|10)$/

/** Do both coordinates point at the same cell? */
export function sameCoord(a: Coord, b: Coord): boolean {
  return a.row === b.row && a.col === b.col
}

/** A string that identifies a cell, handy for Set and Map keys. { row: 4, col: 3 } becomes "4,3". */
export function coordKey(coord: Coord): string {
  return `${coord.row},${coord.col}`
}

/** Is the coordinate a whole-number cell inside a `size` x `size` board? */
export function isInBounds(coord: Coord, size: number = BOARD_SIZE): boolean {
  return (
    Number.isInteger(coord.row) &&
    Number.isInteger(coord.col) &&
    coord.row >= 0 &&
    coord.row < size &&
    coord.col >= 0 &&
    coord.col < size
  )
}

/** Every cell of a `size` x `size` board, row by row. */
export function allCoords(size: number = BOARD_SIZE): Coord[] {
  const cells: Coord[] = []
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      cells.push({ row, col })
    }
  }
  return cells
}

/**
 * Turn a coordinate into text: { row: 4, col: 3 } becomes "D5".
 * Throws a RangeError for a coordinate outside the standard board, because that is a bug
 * in the caller and silently producing text like "undefined1" would hide it.
 */
export function formatCoord(coord: Coord): string {
  if (!isInBounds(coord)) {
    throw new RangeError(
      `Coordinate is outside the board: row ${coord.row}, col ${coord.col}`,
    )
  }
  return `${COLUMN_LETTERS.charAt(coord.col)}${coord.row + 1}`
}

/**
 * Turn text into a coordinate: "D5" becomes { row: 4, col: 3 }.
 * Accepts lowercase and surrounding spaces. Returns null for anything that is not a valid cell.
 */
export function parseCoord(text: string): Coord | null {
  const match = COORD_PATTERN.exec(text.trim().toUpperCase())
  // With noUncheckedIndexedAccess, match groups are `string | undefined`. A null match
  // also ends up here, so one check covers both cases.
  const colLetter = match?.[1]
  const rowText = match?.[2]
  if (colLetter === undefined || rowText === undefined) return null

  return {
    row: parseInt(rowText, 10) - 1,
    col: COLUMN_LETTERS.indexOf(colLetter),
  }
}

/**
 * The cells directly above, below, left, and right of a coordinate that are inside the board,
 * in that order.
 */
export function neighbors(coord: Coord, size: number = BOARD_SIZE): Coord[] {
  const candidates: Coord[] = [
    { row: coord.row - 1, col: coord.col },
    { row: coord.row + 1, col: coord.col },
    { row: coord.row, col: coord.col - 1 },
    { row: coord.row, col: coord.col + 1 },
  ]
  return candidates.filter((candidate) => isInBounds(candidate, size))
}
