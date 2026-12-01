import { BOARD_SIZE, FLEET } from './constants'
import { allCoords } from './coords'
import { type PlacementError, canPlace, createBoard, createShip } from './board'
import { pick, type Rng } from './rng'
import type { Coord, Orientation, PlacedShip, ShipType } from './types'

const ORIENTATIONS: readonly Orientation[] = ['H', 'V']

/** Retries allowed when random placement paints itself into a corner. */
const MAX_ATTEMPTS = 100

/**
 * A random, valid, complete fleet. Ships are placed largest first, each one picked
 * uniformly from the spots that still fit. If a ship has no spot left, start over.
 * Throws if the board is too small for the fleet.
 */
export function randomFleet(rng: Rng, size: number = BOARD_SIZE): PlacedShip[] {
  const cells = allCoords(size)

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let board = createBoard(size)
    let deadEnd = false

    for (const entry of FLEET) {
      const options = cells
        .flatMap((origin) =>
          ORIENTATIONS.map((orientation) =>
            createShip(entry.type, origin, orientation),
          ),
        )
        .filter((ship) => canPlace(board, ship) === null)

      if (options.length === 0) {
        deadEnd = true
        break
      }
      // Every option already passed canPlace, so it can be added directly.
      board = { ...board, ships: [...board.ships, pick(rng, options)] }
    }

    if (!deadEnd) return board.ships
  }

  throw new Error(`Could not place the fleet on a ${size}x${size} board`)
}

export interface PlacementPreview {
  /** The ship as it would sit if placed here. It may stick out of the board. */
  ship: PlacedShip
  /** Why it cannot be placed here, or null if it can. */
  error: PlacementError | null
}

/** What would happen if a ship of this type were placed at `origin`. Does not change anything. */
export function previewPlacement(
  ships: readonly PlacedShip[],
  type: ShipType,
  origin: Coord,
  orientation: Orientation,
  size: number = BOARD_SIZE,
): PlacementPreview {
  const board = { ...createBoard(size), ships: [...ships] }
  const ship = createShip(
    type,
    { row: origin.row, col: origin.col },
    orientation,
  )
  return { ship, error: canPlace(board, ship) }
}

/** The first ship in the fleet (largest first) that is not on the board yet, if any. */
export function nextShipToPlace(ships: readonly PlacedShip[]): ShipType | null {
  const next = FLEET.find(
    (entry) => !ships.some((ship) => ship.type === entry.type),
  )
  return next?.type ?? null
}
