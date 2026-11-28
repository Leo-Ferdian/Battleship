import { coordKey, isInBounds, sameCoord } from './coords'
import { shipAt, shipCells } from './board'
import type {
  Board,
  Coord,
  PlacedShip,
  ShotOutcome,
  ShotRecord,
  Side,
} from './types'

export type ShotError = 'out-of-bounds' | 'already-shot'

export type ShotResult =
  | { ok: true; board: Board; record: ShotRecord }
  | { ok: false; reason: ShotError }

/** The earlier shot at this cell, if there was one. */
export function shotAt(board: Board, coord: Coord): ShotRecord | undefined {
  return board.incoming.find((shot) => sameCoord(shot.coord, coord))
}

/** Has every cell of the ship been hit? */
export function isShipSunk(board: Board, ship: PlacedShip): boolean {
  return shipCells(ship).every((cell) => shotAt(board, cell) !== undefined)
}

/** Ships that are still afloat. */
export function remainingShips(board: Board): PlacedShip[] {
  return board.ships.filter((ship) => !isShipSunk(board, ship))
}

/** True when the board has ships and all of them are sunk. */
export function isFleetSunk(board: Board): boolean {
  return board.ships.length > 0 && remainingShips(board).length === 0
}

/**
 * Fire at a board. Returns a new board and the shot record without changing the original.
 * `turn` is the number of this shot in the game, starting at 1.
 */
export function resolveShot(
  board: Board,
  coord: Coord,
  by: Side,
  turn: number,
): ShotResult {
  if (!isInBounds(coord, board.size))
    return { ok: false, reason: 'out-of-bounds' }
  if (shotAt(board, coord) !== undefined) {
    return { ok: false, reason: 'already-shot' }
  }

  const shot: Coord = { row: coord.row, col: coord.col }
  const ship = shipAt(board, shot)

  let outcome: ShotOutcome = 'miss'
  let record: ShotRecord = { by, coord: shot, outcome, turn }

  if (ship !== undefined) {
    const hitKeys = new Set([
      ...board.incoming.map((s) => coordKey(s.coord)),
      coordKey(shot),
    ])
    const cells = shipCells(ship)
    const sunk = cells.every((cell) => hitKeys.has(coordKey(cell)))
    outcome = sunk ? 'sunk' : 'hit'
    record = sunk
      ? { by, coord: shot, outcome, turn, sunk: { type: ship.type, cells } }
      : { by, coord: shot, outcome, turn }
  }

  return {
    ok: true,
    board: { ...board, incoming: [...board.incoming, record] },
    record,
  }
}
