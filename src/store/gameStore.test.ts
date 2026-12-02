import { describe, expect, it } from 'vitest'
import {
  createGame,
  createSeededRng,
  fireShot,
  randomFleet,
  type Coord,
  type GameState,
} from '../engine'
import {
  createGameStore,
  type GameStoreApi,
  type PlaceSelectedResult,
} from './gameStore'

/** A store in the playing phase with the player to move. */
function playingStore(seed = 1): GameStoreApi {
  for (let s = seed; ; s++) {
    const store = createGameStore()
    const rng = createSeededRng(s)
    store.getState().newGame(s)
    const result = store.getState().startBattle(randomFleet(rng), rng)
    if (!result.ok) throw new Error('setup failed')
    store.getState().beginPlaying()
    if (store.getState().game.turn === 'player') return store
  }
}

describe('gameStore: starting', () => {
  it('begins on the menu with nothing in it', () => {
    const state = createGameStore().getState()
    expect(state.game.phase).toBe('menu')
    expect(state.log).toEqual([])
    expect(state.turnPhase).toBe('idle')
  })

  it('newGame goes to placement', () => {
    const store = createGameStore()
    store.getState().newGame(5)
    expect(store.getState().game.phase).toBe('placement')
    expect(store.getState().game.seed).toBe(5)
  })

  it('startBattle moves to the coin toss and logs who goes first', () => {
    const store = createGameStore()
    const rng = createSeededRng(3)
    store.getState().newGame(3)
    expect(store.getState().startBattle(randomFleet(rng), rng)).toEqual({
      ok: true,
    })
    const state = store.getState()
    expect(state.game.phase).toBe('coinToss')
    expect(state.log).toEqual([{ type: 'coinToss', first: state.game.turn }])
  })

  it('startBattle reports an invalid fleet and changes nothing', () => {
    const store = createGameStore()
    store.getState().newGame(3)
    expect(store.getState().startBattle([], createSeededRng(3))).toEqual({
      ok: false,
      reason: 'invalid-fleet',
    })
    expect(store.getState().game.phase).toBe('placement')
    expect(store.getState().log).toEqual([])
  })

  it('exitToMenu throws everything away', () => {
    const store = playingStore()
    store.getState().exitToMenu()
    expect(store.getState().game.phase).toBe('menu')
    expect(store.getState().log).toEqual([])
  })

  it('switches the view', () => {
    const store = createGameStore()
    store.getState().setViewMode('deck')
    expect(store.getState().viewMode).toBe('deck')
  })
})

describe('gameStore: lockTarget', () => {
  it('locks a free cell on the enemy board', () => {
    const store = playingStore()
    expect(store.getState().lockTarget({ row: 3, col: 4 })).toEqual({
      ok: true,
    })
    expect(store.getState().lockedTarget).toEqual({ row: 3, col: 4 })
  })

  it('copies the coordinate it was given', () => {
    const store = playingStore()
    const coord: Coord = { row: 1, col: 1 }
    store.getState().lockTarget(coord)
    expect(store.getState().lockedTarget).not.toBe(coord)
  })

  it('replaces an earlier lock and can clear it', () => {
    const store = playingStore()
    store.getState().lockTarget({ row: 3, col: 4 })
    store.getState().lockTarget({ row: 5, col: 5 })
    expect(store.getState().lockedTarget).toEqual({ row: 5, col: 5 })
    store.getState().clearTarget()
    expect(store.getState().lockedTarget).toBeNull()
  })

  it('refuses cells outside the board', () => {
    const store = playingStore()
    expect(store.getState().lockTarget({ row: 10, col: 0 })).toEqual({
      ok: false,
      reason: 'out-of-bounds',
    })
    expect(store.getState().lockedTarget).toBeNull()
  })

  it('refuses a cell that was already shot and says so in the log', () => {
    const store = playingStore()
    const shot = fireShot(store.getState().game, 'player', { row: 0, col: 0 })
    if (!shot.ok) throw new Error('setup failed')
    store
      .getState()
      .commitShot({ ...shot.state, turn: 'player' } as GameState, shot.record)

    expect(store.getState().lockTarget({ row: 0, col: 0 })).toEqual({
      ok: false,
      reason: 'already-shot',
    })
    expect(store.getState().lockedTarget).toBeNull()
    expect(store.getState().log.at(-1)).toEqual({
      type: 'notice',
      code: 'alreadyShot',
      coord: { row: 0, col: 0 },
    })
  })

  it('refuses while a turn is in progress', () => {
    const store = playingStore()
    store.getState().setTurnPhase('firing')
    expect(store.getState().lockTarget({ row: 0, col: 0 })).toEqual({
      ok: false,
      reason: 'busy',
    })
  })

  it('refuses outside the playing phase', () => {
    const store = createGameStore()
    store.getState().newGame(1)
    expect(store.getState().lockTarget({ row: 0, col: 0 })).toEqual({
      ok: false,
      reason: 'not-your-turn',
    })
  })

  it('refuses on the computer’s turn', () => {
    const store = playingStore()
    store.setState({ game: { ...store.getState().game, turn: 'ai' } })
    expect(store.getState().lockTarget({ row: 0, col: 0 })).toEqual({
      ok: false,
      reason: 'not-your-turn',
    })
  })
})

describe('gameStore: commitShot', () => {
  it('saves the shot, clears the lock, and counts stats', () => {
    const store = playingStore()
    store.getState().lockTarget({ row: 2, col: 2 })
    const shot = fireShot(store.getState().game, 'player', { row: 2, col: 2 })
    if (!shot.ok) throw new Error('setup failed')

    store.getState().commitShot(shot.state, shot.record)
    const state = store.getState()
    expect(state.game).toBe(shot.state)
    expect(state.lockedTarget).toBeNull()
    expect(state.stats.player.shots).toBe(1)
    expect(state.stats.player.hits).toBe(shot.record.outcome === 'miss' ? 0 : 1)
    expect(state.stats.ai.shots).toBe(0)
    expect(state.log.at(-1)).toMatchObject({
      type: 'shot',
      by: 'player',
      coord: { row: 2, col: 2 },
      outcome: shot.record.outcome,
    })
  })

  it('logs the ship type when a ship is sunk, and the end of the game', () => {
    const store = playingStore()
    const base = createGame(1)
    const sunkRecord = {
      by: 'player' as const,
      coord: { row: 0, col: 1 },
      outcome: 'sunk' as const,
      turn: 9,
      sunk: {
        type: 'destroyer' as const,
        cells: [
          { row: 0, col: 0 },
          { row: 0, col: 1 },
        ],
      },
    }
    store
      .getState()
      .commitShot({ ...base, phase: 'gameOver', winner: 'player' }, sunkRecord)
    expect(store.getState().log.slice(-2)).toEqual([
      {
        type: 'shot',
        by: 'player',
        coord: { row: 0, col: 1 },
        outcome: 'sunk',
        shipType: 'destroyer',
      },
      { type: 'gameOver', winner: 'player' },
    ])
    expect(store.getState().stats.player.hits).toBe(1)
  })

  it('adds notices', () => {
    const store = createGameStore()
    store.getState().addNotice('placeAllShips')
    expect(store.getState().log).toEqual([
      { type: 'notice', code: 'placeAllShips' },
    ])
  })
})

describe('gameStore: placement', () => {
  function placementStore(seed = 1): GameStoreApi {
    const store = createGameStore()
    store.getState().newGame(seed)
    return store
  }

  it('starts with an empty board, the carrier selected, and horizontal', () => {
    expect(placementStore().getState().placement).toEqual({
      ships: [],
      selected: 'carrier',
      orientation: 'H',
    })
  })

  it('places the selected ship and moves on to the next one', () => {
    const store = placementStore()
    expect(store.getState().placeSelected({ row: 0, col: 0 })).toEqual({
      ok: true,
      type: 'carrier',
      complete: false,
    })
    const { placement } = store.getState()
    expect(placement.ships).toHaveLength(1)
    expect(placement.selected).toBe('battleship')
  })

  it('rotates between horizontal and vertical, and places that way', () => {
    const store = placementStore()
    store.getState().rotate()
    expect(store.getState().placement.orientation).toBe('V')
    store.getState().placeSelected({ row: 0, col: 0 })
    expect(store.getState().placement.ships[0]?.orientation).toBe('V')
    store.getState().rotate()
    expect(store.getState().placement.orientation).toBe('H')
  })

  it('refuses spots that are off the board or overlap, and saves nothing', () => {
    const store = placementStore()
    expect(store.getState().placeSelected({ row: 0, col: 7 })).toEqual({
      ok: false,
      reason: 'out-of-bounds',
    })
    store.getState().placeSelected({ row: 0, col: 0 })
    expect(store.getState().placeSelected({ row: 0, col: 1 })).toEqual({
      ok: false,
      reason: 'overlap',
    })
    expect(store.getState().placement.ships).toHaveLength(1)
    expect(store.getState().placement.selected).toBe('battleship')
  })

  it('copies the origin it was given', () => {
    const store = placementStore()
    const origin = { row: 3, col: 3 }
    store.getState().placeSelected(origin)
    expect(store.getState().placement.ships[0]?.origin).not.toBe(origin)
  })

  it('says complete when the fifth ship goes down, and then has nothing selected', () => {
    const store = placementStore()
    let last: PlaceSelectedResult = { ok: false, reason: 'no-selection' }
    for (let row = 0; row < 5; row++)
      last = store.getState().placeSelected({ row, col: 0 })
    expect(last).toMatchObject({ ok: true, type: 'destroyer', complete: true })
    expect(store.getState().placement.selected).toBeNull()
    expect(store.getState().placeSelected({ row: 7, col: 0 })).toEqual({
      ok: false,
      reason: 'no-selection',
    })
  })

  it('selecting an unplaced ship keeps the orientation', () => {
    const store = placementStore()
    store.getState().rotate()
    store.getState().selectShip('cruiser')
    expect(store.getState().placement).toMatchObject({
      selected: 'cruiser',
      orientation: 'V',
    })
  })

  it('selecting a placed ship lifts it and takes on its orientation', () => {
    const store = placementStore()
    store.getState().placeSelected({ row: 0, col: 0 }) // carrier, horizontal
    store.getState().rotate()
    store.getState().selectShip('carrier')
    expect(store.getState().placement).toEqual({
      ships: [],
      selected: 'carrier',
      orientation: 'H',
    })
  })

  it('picks up the ship under a cell, and ignores empty cells', () => {
    const store = placementStore()
    store.getState().placeSelected({ row: 2, col: 2 }) // carrier across row 2
    expect(store.getState().pickUpAt({ row: 5, col: 5 })).toBeNull()
    expect(store.getState().placement.ships).toHaveLength(1)
    expect(store.getState().pickUpAt({ row: 2, col: 4 })).toBe('carrier')
    expect(store.getState().placement).toEqual({
      ships: [],
      selected: 'carrier',
      orientation: 'H',
    })
  })

  it('randomizes into a complete valid fleet and clears the selection', () => {
    const store = placementStore()
    store.getState().randomizePlacement(createSeededRng(5))
    expect(store.getState().placement.ships).toHaveLength(5)
    expect(store.getState().placement.selected).toBeNull()
  })

  it('resets to an empty board', () => {
    const store = placementStore()
    store.getState().randomizePlacement(createSeededRng(5))
    store.getState().rotate()
    store.getState().resetPlacement()
    expect(store.getState().placement).toEqual({
      ships: [],
      selected: 'carrier',
      orientation: 'H',
    })
  })

  it('a new game starts the draft over', () => {
    const store = placementStore()
    store.getState().randomizePlacement(createSeededRng(5))
    store.getState().newGame(2)
    expect(store.getState().placement.ships).toEqual([])
  })

  it('ignores every placement action outside the placement phase', () => {
    const store = playingStore()
    const before = store.getState().placement
    store.getState().selectShip('cruiser')
    store.getState().rotate()
    store.getState().randomizePlacement(createSeededRng(1))
    store.getState().resetPlacement()
    expect(store.getState().pickUpAt({ row: 0, col: 0 })).toBeNull()
    expect(store.getState().placeSelected({ row: 0, col: 0 })).toEqual({
      ok: false,
      reason: 'no-selection',
    })
    expect(store.getState().placement).toEqual(before)
  })

  it('will not start the battle until the fleet is complete', () => {
    const store = placementStore()
    expect(store.getState().startBattleFromDraft()).toEqual({
      ok: false,
      reason: 'incomplete',
    })
    expect(store.getState().game.phase).toBe('placement')
    store.getState().placeSelected({ row: 0, col: 0 })
    expect(store.getState().startBattleFromDraft()).toEqual({
      ok: false,
      reason: 'incomplete',
    })
  })

  it('starts the battle from a complete draft, the same way every time for one seed', () => {
    const outcome = (seed: number) => {
      const store = placementStore(seed)
      store.getState().randomizePlacement(createSeededRng(99))
      expect(store.getState().startBattleFromDraft()).toEqual({ ok: true })
      return store.getState()
    }
    const a = outcome(4)
    expect(a.game.phase).toBe('coinToss')
    expect(a.log).toEqual([{ type: 'coinToss', first: a.game.turn }])
    expect(outcome(4).game.boards.ai.ships).toEqual(a.game.boards.ai.ships)
  })

  it('reports a wrong phase when asked to start twice', () => {
    const store = placementStore()
    store.getState().randomizePlacement(createSeededRng(5))
    store.getState().startBattleFromDraft()
    expect(store.getState().startBattleFromDraft()).toEqual({
      ok: false,
      reason: 'wrong-phase',
    })
  })
})

describe('gameStore: log and alert details', () => {
  it('logs the target when it is locked', () => {
    const store = playingStore()
    store.getState().lockTarget({ row: 3, col: 4 })
    expect(store.getState().log.at(-1)).toEqual({
      type: 'targetLocked',
      coord: { row: 3, col: 4 },
    })
  })

  it('adds notices with or without a cell', () => {
    const store = playingStore()
    store.getState().addNotice('selectTargetFirst')
    expect(store.getState().log.at(-1)).toEqual({
      type: 'notice',
      code: 'selectTargetFirst',
    })
  })

  it('clears the deck alert when the deck is shown', () => {
    const store = playingStore()
    store.getState().raiseDeckAlert()
    expect(store.getState().deckAlert).toBe(true)
    store.getState().setViewMode('radar')
    expect(store.getState().deckAlert).toBe(true)
    store.getState().setViewMode('deck')
    expect(store.getState().deckAlert).toBe(false)
  })
})
