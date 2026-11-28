import type { ShipType } from './types'

export const BOARD_SIZE = 10

export interface FleetEntry {
  readonly type: ShipType
  readonly length: number
}

/** Length of each ship type, in cells. */
export const SHIP_LENGTH: Readonly<Record<ShipType, number>> = {
  carrier: 5,
  battleship: 4,
  cruiser: 3,
  submarine: 3,
  destroyer: 2,
}

/** The classic fleet, from the largest ship to the smallest. */
export const FLEET: readonly FleetEntry[] = [
  { type: 'carrier', length: SHIP_LENGTH.carrier },
  { type: 'battleship', length: SHIP_LENGTH.battleship },
  { type: 'cruiser', length: SHIP_LENGTH.cruiser },
  { type: 'submarine', length: SHIP_LENGTH.submarine },
  { type: 'destroyer', length: SHIP_LENGTH.destroyer },
]

/** Total number of cells occupied by a full fleet. */
export const TOTAL_SHIP_CELLS = FLEET.reduce(
  (sum, ship) => sum + ship.length,
  0,
)
