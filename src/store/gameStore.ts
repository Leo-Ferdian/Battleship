import { createStore, type StoreApi } from 'zustand/vanilla'
import {
  beginPlaying,
  createGame,
  isInBounds,
  shotAt,
  startBattle,
  type Coord,
  type GameState,
  type PlacedShip,
  type Rng,
  type ShipType,
  type ShotError,
  type ShotOutcome,
  type ShotRecord,
  type Side,
  type StartError,
} from '../engine'

/** Where the current turn is in its sequence. Player input only counts during `idle`. */
export type TurnPhase =
  | 'idle'
  | 'locking'
  | 'firing'
  | 'impact'
  | 'sinking'
  | 'handoff'
  | 'aiThinking'

export type ViewMode = 'radar' | 'deck'

/**
 * One line of the communications log, stored as data. The screen turns it into text
 * in the current language, so switching language also rewrites the log.
 */
export type LogEvent =
  | { type: 'coinToss'; first: Side }
  | {
      type: 'shot'
      by: Side
      coord: Coord
      outcome: ShotOutcome
      /** Only present when the shot sank a ship. */
      shipType?: ShipType
    }
  | {
      type: 'notice'
      code: 'alreadyShot' | 'placeAllShips' | 'attackedWhileRadar'
    }
  | { type: 'gameOver'; winner: Side }

export interface SideStats {
  shots: number
  hits: number
}

export interface GameStoreState {
  game: GameState
  turnPhase: TurnPhase
  viewMode: ViewMode
  /** The cell the player has marked to fire at, if any. */
  lockedTarget: Coord | null
  log: LogEvent[]
  stats: Record<Side, SideStats>
}

export type LockError = 'not-your-turn' | 'busy' | ShotError

export type LockResult = { ok: true } | { ok: false; reason: LockError }
export type StartBattleResult = { ok: true } | { ok: false; reason: StartError }

export interface GameStoreActions {
  /** Start over in the placement phase. */
  newGame(seed: number): void
  /** Lock in the player's fleet and set up the computer's. Moves to the coin toss. */
  startBattle(playerShips: readonly PlacedShip[], rng: Rng): StartBattleResult
  /** Leave the coin toss and begin taking turns. */
  beginPlaying(): void
  /** Throw everything away and go back to the menu. */
  exitToMenu(): void
  setViewMode(mode: ViewMode): void
  /** Mark a cell on the enemy board as the next target. */
  lockTarget(coord: Coord): LockResult
  clearTarget(): void
  addNotice(code: 'alreadyShot' | 'placeAllShips' | 'attackedWhileRadar'): void
  /** Used by the turn controller. */
  setTurnPhase(phase: TurnPhase): void
  /** Used by the turn controller: save a finished shot to the game, the log, and the stats. */
  commitShot(next: GameState, record: ShotRecord): void
}

export type GameStore = GameStoreState & GameStoreActions
export type GameStoreApi = StoreApi<GameStore>

function initialState(): GameStoreState {
  return {
    game: { ...createGame(0), phase: 'menu' },
    turnPhase: 'idle',
    viewMode: 'radar',
    lockedTarget: null,
    log: [],
    stats: { player: { shots: 0, hits: 0 }, ai: { shots: 0, hits: 0 } },
  }
}

function shotEvent(record: ShotRecord): LogEvent {
  const base = {
    type: 'shot' as const,
    by: record.by,
    coord: record.coord,
    outcome: record.outcome,
  }
  return record.sunk ? { ...base, shipType: record.sunk.type } : base
}

export function createGameStore(): GameStoreApi {
  return createStore<GameStore>()((set, get) => ({
    ...initialState(),

    newGame(seed) {
      set({ ...initialState(), game: createGame(seed) })
    },

    startBattle(playerShips, rng) {
      const result = startBattle(get().game, playerShips, rng)
      if (!result.ok) return result
      set((state) => ({
        game: result.state,
        viewMode: 'radar',
        log: [...state.log, { type: 'coinToss', first: result.state.turn }],
      }))
      return { ok: true }
    },

    beginPlaying() {
      set((state) => ({ game: beginPlaying(state.game) }))
    },

    exitToMenu() {
      set(initialState())
    },

    setViewMode(mode) {
      set({ viewMode: mode })
    },

    lockTarget(coord) {
      const { game, turnPhase } = get()
      if (game.phase !== 'playing' || game.turn !== 'player') {
        return { ok: false, reason: 'not-your-turn' }
      }
      if (turnPhase !== 'idle') return { ok: false, reason: 'busy' }
      if (!isInBounds(coord, game.boards.ai.size)) {
        return { ok: false, reason: 'out-of-bounds' }
      }
      if (shotAt(game.boards.ai, coord) !== undefined) {
        get().addNotice('alreadyShot')
        return { ok: false, reason: 'already-shot' }
      }
      set({ lockedTarget: { row: coord.row, col: coord.col } })
      return { ok: true }
    },

    clearTarget() {
      set({ lockedTarget: null })
    },

    addNotice(code) {
      set((state) => ({ log: [...state.log, { type: 'notice', code }] }))
    },

    setTurnPhase(phase) {
      set({ turnPhase: phase })
    },

    commitShot(next, record) {
      set((state) => {
        const events: LogEvent[] = [shotEvent(record)]
        if (next.phase === 'gameOver' && next.winner !== null) {
          events.push({ type: 'gameOver', winner: next.winner })
        }
        const before = state.stats[record.by]
        return {
          game: next,
          lockedTarget: null,
          log: [...state.log, ...events],
          stats: {
            ...state.stats,
            [record.by]: {
              shots: before.shots + 1,
              hits: before.hits + (record.outcome === 'miss' ? 0 : 1),
            },
          },
        }
      })
    },
  }))
}
