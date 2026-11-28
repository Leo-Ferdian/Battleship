import { BOARD_SIZE, FLEET, SHIP_LENGTH } from './constants'
import { coordKey, isInBounds, sameCoord } from './coords'
import type { Board, Coord, Orientation, PlacedShip, ShipType } from './types'

export type PlacementError = 'duplicate-type' | 'out-of-bounds' | 'overlap'

export type PlaceResult =
  { ok: true; board: Board } | { ok: false; reason: PlacementError }

/** An empty board with no ships and no shots. */
export function createBoard(size: number = BOARD_SIZE): Board {
  return { size, ships: [], incoming: [] }
}

/** Build a ship of the given type. Its length comes from SHIP_LENGTH. */
export function createShip(
  type: ShipType,
  origin: Coord,
  orientation: Orientation,
): PlacedShip {
  return { type, length: SHIP_LENGTH[type], origin, orientation }
}

/** Every cell the ship covers, starting at its origin. */
export function shipCells(ship: PlacedShip): Coord[] {
  const cells: Coord[] = []
  for (let i = 0; i < ship.length; i++) {
    cells.push(
      ship.orientation === 'H'
        ? { row: ship.origin.row, col: ship.origin.col + i }
        : { row: ship.origin.row + i, col: ship.origin.col },
    )
  }
  return cells
}

/**
 * Why a ship cannot be added to the board, or null if it can.
 * Checked in this order: duplicate type, out of bounds, overlap.
 */
export function canPlace(
  board: Board,
  ship: PlacedShip,
): PlacementError | null {
  if (board.ships.some((existing) => existing.type === ship.type)) {
    return 'duplicate-type'
  }
  const cells = shipCells(ship)
  if (!cells.every((cell) => isInBounds(cell, board.size))) {
    return 'out-of-bounds'
  }
  const taken = new Set(board.ships.flatMap(shipCells).map(coordKey))
  if (cells.some((cell) => taken.has(coordKey(cell)))) {
    return 'overlap'
  }
  return null
}

/** Add a ship, returning a new board. The original board is not changed. */
export function placeShip(board: Board, ship: PlacedShip): PlaceResult {
  const reason = canPlace(board, ship)
  if (reason !== null) return { ok: false, reason }
  return { ok: true, board: { ...board, ships: [...board.ships, ship] } }
}

/** Take a ship off the board by type, returning a new board. */
export function removeShip(board: Board, type: ShipType): Board {
  return { ...board, ships: board.ships.filter((ship) => ship.type !== type) }
}

/** The ship covering a cell, if any. */
export function shipAt(board: Board, coord: Coord): PlacedShip | undefined {
  return board.ships.find((ship) =>
    shipCells(ship).some((cell) => sameCoord(cell, coord)),
  )
}

/** Build a board from a list of ships, stopping at the first one that does not fit. */
export function boardFromShips(
  ships: readonly PlacedShip[],
  size: number = BOARD_SIZE,
): PlaceResult {
  let board = createBoard(size)
  for (const ship of ships) {
    const result = placeShip(board, ship)
    if (!result.ok) return result
    board = result.board
  }
  return { ok: true, board }
}

/** Does the board hold exactly one ship of every type in the fleet? */
export function isCompleteFleet(board: Board): boolean {
  return (
    board.ships.length === FLEET.length &&
    FLEET.every((entry) => board.ships.some((ship) => ship.type === entry.type))
  )
}
