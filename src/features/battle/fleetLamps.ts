import {
  FLEET,
  coordKey,
  shipCells,
  type PlacedShip,
  type ShipType,
  type ShotRecord,
} from '../../engine'

export type LampState = 'intact' | 'hit' | 'sunk'

export interface FleetLamp {
  type: ShipType
  length: number
  state: LampState
  /** Cells of this ship that were hit. Always 0 on the radar until the ship sinks. */
  hits: number
}

/**
 * The enemy fleet as far as the player knows it: a ship is either still afloat or sunk.
 * Hits on a ship that is not sunk yet are not tied to a ship, so they are not shown here.
 */
export function radarFleetStatus(
  shotsOnEnemy: readonly ShotRecord[],
): FleetLamp[] {
  const sunk = new Set<ShipType>()
  for (const shot of shotsOnEnemy) if (shot.sunk) sunk.add(shot.sunk.type)
  return FLEET.map(({ type, length }) =>
    sunk.has(type)
      ? { type, length, state: 'sunk', hits: length }
      : { type, length, state: 'intact', hits: 0 },
  )
}

/** The player's own fleet, with the damage each ship has taken. */
export function deckFleetStatus(
  ships: readonly PlacedShip[],
  shotsOnPlayer: readonly ShotRecord[],
): FleetLamp[] {
  const hitKeys = new Set(
    shotsOnPlayer
      .filter((shot) => shot.outcome !== 'miss')
      .map((shot) => coordKey(shot.coord)),
  )
  return FLEET.map(({ type, length }) => {
    const ship = ships.find((candidate) => candidate.type === type)
    const hits =
      ship === undefined
        ? 0
        : shipCells(ship).filter((cell) => hitKeys.has(coordKey(cell))).length
    const state: LampState =
      hits === 0 ? 'intact' : hits >= length ? 'sunk' : 'hit'
    return { type, length, state, hits }
  })
}

export function shipsAfloat(lamps: readonly FleetLamp[]): number {
  return lamps.filter((lamp) => lamp.state !== 'sunk').length
}
