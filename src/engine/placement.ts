import { BOARD_SIZE, FLEET } from './constants'
import { allCoords } from './coords'
import { canPlace, createBoard, createShip } from './board'
import { pick, type Rng } from './rng'
import type { Orientation, PlacedShip } from './types'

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
