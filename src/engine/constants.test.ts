import { describe, expect, it } from 'vitest'
import { BOARD_SIZE, FLEET, TOTAL_SHIP_CELLS } from './constants'

describe('constants', () => {
  it('uses a 10x10 board', () => {
    expect(BOARD_SIZE).toBe(10)
  })

  it('has the classic five-ship fleet', () => {
    expect(FLEET.map((ship) => [ship.type, ship.length])).toEqual([
      ['carrier', 5],
      ['battleship', 4],
      ['cruiser', 3],
      ['submarine', 3],
      ['destroyer', 2],
    ])
  })

  it('totals 17 ship cells', () => {
    expect(TOTAL_SHIP_CELLS).toBe(17)
  })
})
