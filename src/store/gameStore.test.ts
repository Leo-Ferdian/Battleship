import { describe, expect, it } from 'vitest'
import {
  createGame,
  createSeededRng,
  fireShot,
  randomFleet,
  type Coord,
  type GameState,
} from '../engine'
import { createGameStore, type GameStoreApi } from './gameStore'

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
