import { BOARD_SIZE } from './constants'
import { boardFromShips, createBoard, isCompleteFleet } from './board'
import { randomFleet } from './placement'
import type { Rng } from './rng'
import {
  type ShotError,
  isFleetSunk,
  remainingShips,
  resolveShot,
} from './shooting'
import type {
  AiView,
  Coord,
  GameState,
  PlacedShip,
  ShotRecord,
  Side,
} from './types'

export type StartError = 'wrong-phase' | 'invalid-fleet'
export type FireError = 'wrong-phase' | 'not-your-turn' | ShotError

export type StartResult =
  { ok: true; state: GameState } | { ok: false; reason: StartError }

export type FireResult =
  | { ok: true; state: GameState; record: ShotRecord }
  | { ok: false; reason: FireError }

export function opponent(side: Side): Side {
  return side === 'player' ? 'ai' : 'player'
}

/** A new game, waiting for the player to place ships. */
export function createGame(seed: number): GameState {
  return {
    phase: 'placement',
    boards: { player: createBoard(BOARD_SIZE), ai: createBoard(BOARD_SIZE) },
    turn: 'player',
    winner: null,
    seed,
  }
}

/**
 * Lock in the player's fleet, place the computer's fleet at random, and pick who shoots
 * first. Moves the game to the coin toss.
 */
export function startBattle(
  state: GameState,
  playerShips: readonly PlacedShip[],
  rng: Rng,
): StartResult {
  if (state.phase !== 'placement') return { ok: false, reason: 'wrong-phase' }

  const built = boardFromShips(playerShips, BOARD_SIZE)
  if (!built.ok || !isCompleteFleet(built.board)) {
    return { ok: false, reason: 'invalid-fleet' }
  }

  const aiBoard = {
    size: BOARD_SIZE,
    ships: randomFleet(rng, BOARD_SIZE),
    incoming: [],
  }
  return {
    ok: true,
    state: {
      ...state,
      phase: 'coinToss',
      boards: { player: built.board, ai: aiBoard },
      turn: rng.next() < 0.5 ? 'player' : 'ai',
    },
  }
}

/** Move from the coin toss to play. Any other phase is returned unchanged. */
export function beginPlaying(state: GameState): GameState {
  return state.phase === 'coinToss' ? { ...state, phase: 'playing' } : state
}

/** One side fires at the other. Returns the new state and the shot record. */
export function fireShot(state: GameState, by: Side, coord: Coord): FireResult {
  if (state.phase !== 'playing') return { ok: false, reason: 'wrong-phase' }
  if (state.turn !== by) return { ok: false, reason: 'not-your-turn' }

  const target = opponent(by)
  const turnNumber =
    state.boards.player.incoming.length + state.boards.ai.incoming.length + 1
  const result = resolveShot(state.boards[target], coord, by, turnNumber)
  if (!result.ok) return result

  const boards = { ...state.boards, [target]: result.board }
  const over = isFleetSunk(result.board)
  return {
    ok: true,
    record: result.record,
    state: {
      ...state,
      boards,
      phase: over ? 'gameOver' : state.phase,
      winner: over ? by : null,
      turn: over ? state.turn : target,
    },
  }
}

/** What the computer is allowed to know. It never includes where the player's ships are. */
export function getAiView(state: GameState): AiView {
  const playerBoard = state.boards.player
  return {
    size: playerBoard.size,
    shots: playerBoard.incoming,
    remainingLengths: remainingShips(playerBoard).map((ship) => ship.length),
  }
}
