import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { createShip } from './board'
import { allCoords } from './coords'
import {
  beginPlaying,
  createGame,
  fireShot,
  getAiView,
  opponent,
  startBattle,
} from './game'
import { randomFleet } from './placement'
import { createSeededRng, shuffle } from './rng'
import { isFleetSunk } from './shooting'
import type { GameState, PlacedShip } from './types'

const validFleet: PlacedShip[] = [
  createShip('carrier', { row: 0, col: 0 }, 'H'),
  createShip('battleship', { row: 1, col: 0 }, 'H'),
  createShip('cruiser', { row: 2, col: 0 }, 'H'),
  createShip('submarine', { row: 3, col: 0 }, 'H'),
  createShip('destroyer', { row: 4, col: 0 }, 'H'),
]

function playingGame(seed = 1): GameState {
  const started = startBattle(
    createGame(seed),
    validFleet,
    createSeededRng(seed),
  )
  if (!started.ok) throw new Error('setup failed')
  return beginPlaying(started.state)
}

describe('opponent', () => {
  it('flips the side', () => {
    expect(opponent('player')).toBe('ai')
    expect(opponent('ai')).toBe('player')
  })
})

describe('createGame', () => {
  it('starts in placement with empty boards', () => {
    const game = createGame(42)
    expect(game.phase).toBe('placement')
    expect(game.seed).toBe(42)
    expect(game.winner).toBeNull()
    expect(game.boards.player.ships).toEqual([])
    expect(game.boards.ai.ships).toEqual([])
  })
})

describe('startBattle', () => {
  it('moves to the coin toss with both fleets in place', () => {
    const result = startBattle(createGame(1), validFleet, createSeededRng(1))
    if (!result.ok) throw new Error('should start')
    expect(result.state.phase).toBe('coinToss')
    expect(result.state.boards.player.ships).toHaveLength(5)
    expect(result.state.boards.ai.ships).toHaveLength(5)
  })

  it('picks both first players across seeds', () => {
    const firsts = new Set<string>()
    for (let seed = 0; seed < 30; seed++) {
      const result = startBattle(
        createGame(seed),
        validFleet,
        createSeededRng(seed),
      )
      if (result.ok) firsts.add(result.state.turn)
    }
    expect(firsts).toEqual(new Set(['player', 'ai']))
  })

  it('rejects an incomplete fleet', () => {
    const result = startBattle(
      createGame(1),
      validFleet.slice(0, 4),
      createSeededRng(1),
    )
    expect(result).toEqual({ ok: false, reason: 'invalid-fleet' })
  })

  it('rejects overlapping ships', () => {
    const bad = [
      validFleet[0]!,
      createShip('battleship', { row: 0, col: 1 }, 'V'),
    ]
    const result = startBattle(createGame(1), bad, createSeededRng(1))
    expect(result).toEqual({ ok: false, reason: 'invalid-fleet' })
  })

  it('rejects starting twice', () => {
    const first = startBattle(createGame(1), validFleet, createSeededRng(1))
    if (!first.ok) throw new Error('should start')
    expect(startBattle(first.state, validFleet, createSeededRng(1))).toEqual({
      ok: false,
      reason: 'wrong-phase',
    })
  })
})

describe('beginPlaying', () => {
  it('moves from coin toss to playing and ignores other phases', () => {
    const started = startBattle(createGame(1), validFleet, createSeededRng(1))
    if (!started.ok) throw new Error('should start')
    const playing = beginPlaying(started.state)
    expect(playing.phase).toBe('playing')
    expect(beginPlaying(playing)).toBe(playing)
  })
})

describe('fireShot', () => {
  it('refuses to fire outside the playing phase', () => {
    expect(fireShot(createGame(1), 'player', { row: 0, col: 0 })).toEqual({
      ok: false,
      reason: 'wrong-phase',
    })
  })

  it('refuses to fire out of turn', () => {
    const game = playingGame()
    const other = opponent(game.turn)
    expect(fireShot(game, other, { row: 0, col: 0 })).toEqual({
      ok: false,
      reason: 'not-your-turn',
    })
  })

  it('passes shot errors through', () => {
    const game = playingGame()
    expect(fireShot(game, game.turn, { row: 10, col: 0 })).toEqual({
      ok: false,
      reason: 'out-of-bounds',
    })
  })

  it('records the shot on the target board, numbers it, and passes the turn', () => {
    const game = playingGame()
    const shooter = game.turn
    const result = fireShot(game, shooter, { row: 9, col: 9 })
    if (!result.ok) throw new Error('shot failed')
    expect(result.record.turn).toBe(1)
    expect(result.state.boards[opponent(shooter)].incoming).toHaveLength(1)
    expect(result.state.boards[shooter].incoming).toHaveLength(0)
    expect(result.state.turn).toBe(opponent(shooter))
    expect(game.boards.player.incoming).toHaveLength(0)
  })

  it('rejects a repeated cell', () => {
    const game = playingGame()
    const first = fireShot(game, game.turn, { row: 9, col: 9 })
    if (!first.ok) throw new Error('shot failed')
    const second = fireShot(first.state, first.state.turn, { row: 5, col: 5 })
    if (!second.ok) throw new Error('shot failed')
    const third = fireShot(second.state, second.state.turn, { row: 9, col: 9 })
    expect(third).toEqual({ ok: false, reason: 'already-shot' })
  })
})

describe('full games', () => {
  it('always finish with a winner when both sides shoot at random', () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const rng = createSeededRng(seed)
        const started = startBattle(createGame(seed), randomFleet(rng), rng)
        if (!started.ok) throw new Error('should start')
        let game = beginPlaying(started.state)

        const queues = {
          player: shuffle(rng, allCoords()),
          ai: shuffle(rng, allCoords()),
        }
        let shots = 0
        while (game.phase === 'playing') {
          const side = game.turn
          const coord = queues[side].pop()!
          const result = fireShot(game, side, coord)
          if (!result.ok) throw new Error(`unexpected: ${result.reason}`)
          expect(result.record.turn).toBe(++shots)
          game = result.state
        }

        expect(game.phase).toBe('gameOver')
        expect(game.winner).not.toBeNull()
        expect(shots).toBeLessThanOrEqual(200)
        expect(isFleetSunk(game.boards[opponent(game.winner!)])).toBe(true)
        expect(isFleetSunk(game.boards[game.winner!])).toBe(false)
      }),
      { numRuns: 50 },
    )
  })
})

describe('getAiView', () => {
  it('shows only shots and remaining lengths, never ship positions', () => {
    const game = playingGame()
    const view = getAiView(game)
    expect(view).toEqual({
      size: 10,
      shots: [],
      remainingLengths: [5, 4, 3, 3, 2],
    })
    expect(Object.keys(view).sort()).toEqual([
      'remainingLengths',
      'shots',
      'size',
    ])
  })

  it('drops a ship length once that ship is sunk', () => {
    let game = playingGame()
    // The AI sinks the player's destroyer at row 4, cols 0-1.
    game = { ...game, turn: 'ai' }
    for (const col of [0, 1]) {
      const result = fireShot(game, 'ai', { row: 4, col })
      if (!result.ok) throw new Error('shot failed')
      // Hand the turn back so the AI can keep shooting in this test.
      game = { ...result.state, turn: 'ai' }
    }
    expect(getAiView(game).remainingLengths).toEqual([5, 4, 3, 3])
    expect(getAiView(game).shots).toHaveLength(2)
  })
})
