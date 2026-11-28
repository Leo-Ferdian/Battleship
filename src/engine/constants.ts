import type { ShipType } from './types'

export const BOARD_SIZE = 10

export interface FleetEntry {
  readonly type: ShipType
  readonly length: number
}

/** The classic fleet, from the largest ship to the smallest. */
export const FLEET: readonly FleetEntry[] = [
  { type: 'carrier', length: 5 },
  { type: 'battleship', length: 4 },
  { type: 'cruiser', length: 3 },
  { type: 'submarine', length: 3 },
  { type: 'destroyer', length: 2 },
]

/** Total number of cells occupied by a full fleet. */
export const TOTAL_SHIP_CELLS = FLEET.reduce(
  (sum, ship) => sum + ship.length,
  0,
)
