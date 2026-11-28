import { BOARD_SIZE } from './constants'
import type { Coord } from './types'

/** Column letters for the standard 10x10 board. Column 0 is "A", column 9 is "J". */
export const COLUMN_LETTERS = 'ABCDEFGHIJ'

/**
 * Example (already done): two coordinates point at the same cell.
 * Follow this style for the functions below.
 */
export function sameCoord(a: Coord, b: Coord): boolean {
  return a.row === b.row && a.col === b.col
}

/**
 * Is the coordinate inside a `size` x `size` board?
 * Rows and columns run from 0 to size - 1.
 *
 * TODO (your exercise)
 */
export function isInBounds(coord: Coord, size: number = BOARD_SIZE): boolean {
  return (
    coord.row >= 0 && coord.row < size && coord.col >= 0 && coord.col < size
  )
}

/**
 * Turn a coordinate into text: { row: 4, col: 3 } becomes "D5".
 * Rows are shown starting at 1, columns as letters.
 *
 * TODO (your exercise)
 */
export function formatCoord(coord: Coord): string {
  return `${COLUMN_LETTERS[coord.col]}${coord.row + 1}`
}

/**
 * Turn text into a coordinate: "D5" becomes { row: 4, col: 3 }.
 * - Accept lowercase ("d5") and surrounding spaces (" d5 ").
 * - Return null for anything that is not a valid cell on the 10x10 board
 *   (for example "", "K1", "A0", "A11", "5D", "AA1").
 *
 * Hint: with `noUncheckedIndexedAccess` on, `match[1]` and `text[0]` have the type
 * `string | undefined`, so handle the `undefined` case instead of using `!`.
 *
 * TODO (your exercise)
 */
export function parseCoord(text: string): Coord | null {
  const match = text
    .trim()
    .toUpperCase()
    .match(/^([A-J])([1-9]|10)$/)
  if (!match) return null

  const colLetter = match[1]
  const rowText = match[2]
  if (colLetter === undefined || rowText === undefined) return null

  const col = COLUMN_LETTERS.indexOf(colLetter)
  const row = parseInt(rowText, 10) - 1
  return { row, col }
}

/**
 * The cells directly above, below, left, and right of a coordinate,
 * keeping only the ones that are inside the board.
 * The order must be: up, down, left, right.
 *
 * TODO (your exercise)
 */
export function neighbors(coord: Coord, size: number = BOARD_SIZE): Coord[] {
  return [
    isInBounds({ row: coord.row - 1, col: coord.col }, size)
      ? { row: coord.row - 1, col: coord.col }
      : null,
    isInBounds({ row: coord.row + 1, col: coord.col }, size)
      ? { row: coord.row + 1, col: coord.col }
      : null,
    isInBounds({ row: coord.row, col: coord.col - 1 }, size)
      ? { row: coord.row, col: coord.col - 1 }
      : null,
    isInBounds({ row: coord.row, col: coord.col + 1 }, size)
      ? { row: coord.row, col: coord.col + 1 }
      : null,
  ].filter((c): c is Coord => c !== null)
}
