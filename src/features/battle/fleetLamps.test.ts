import { describe, expect, it } from 'vitest'
import { createShip, type ShotRecord } from '../../engine'
import { deckFleetStatus, radarFleetStatus, shipsAfloat } from './fleetLamps'

const miss = (row: number, col: number): ShotRecord => ({
  by: 'ai',
  turn: 1,
  coord: { row, col },
  outcome: 'miss',
})
const hit = (row: number, col: number): ShotRecord => ({
  by: 'ai',
  turn: 1,
  coord: { row, col },
  outcome: 'hit',
})

describe('radarFleetStatus', () => {
  it('shows every ship afloat before anything sinks', () => {
    const lamps = radarFleetStatus([miss(0, 0), hit(1, 1)])
    expect(lamps.map((lamp) => lamp.state)).toEqual(Array(5).fill('intact'))
    expect(shipsAfloat(lamps)).toBe(5)
  })

  it('marks a sunk ship', () => {
    const destroyer = createShip('destroyer', { row: 0, col: 0 }, 'H')
    const sunkShot: ShotRecord = {
      by: 'player',
      turn: 1,
      coord: { row: 0, col: 1 },
      outcome: 'sunk',
      sunk: {
        type: 'destroyer',
        cells: [
          { row: 0, col: 0 },
          { row: 0, col: 1 },
        ],
      },
    }
    expect(destroyer.type).toBe('destroyer')
    const lamps = radarFleetStatus([sunkShot])
    const lamp = lamps.find((l) => l.type === 'destroyer')
    expect(lamp).toMatchObject({ state: 'sunk', hits: 2, length: 2 })
    expect(shipsAfloat(lamps)).toBe(4)
  })
})

describe('deckFleetStatus', () => {
  const ships = [
    createShip('carrier', { row: 0, col: 0 }, 'H'),
    createShip('destroyer', { row: 5, col: 5 }, 'V'),
  ]

  it('counts damage per ship', () => {
    const lamps = deckFleetStatus(ships, [hit(0, 0), hit(0, 1), miss(9, 9)])
    expect(lamps.find((l) => l.type === 'carrier')).toMatchObject({
      state: 'hit',
      hits: 2,
    })
    expect(lamps.find((l) => l.type === 'destroyer')).toMatchObject({
      state: 'intact',
      hits: 0,
    })
  })

  it('marks a ship sunk when every cell is hit', () => {
    const lamps = deckFleetStatus(ships, [hit(5, 5), hit(6, 5)])
    expect(lamps.find((l) => l.type === 'destroyer')?.state).toBe('sunk')
  })

  it('treats ships that are not placed as undamaged', () => {
    const lamps = deckFleetStatus([], [hit(0, 0)])
    expect(lamps.every((l) => l.state === 'intact')).toBe(true)
  })
})
