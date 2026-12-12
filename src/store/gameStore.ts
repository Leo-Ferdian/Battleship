import { createStore, type StoreApi } from 'zustand/vanilla'
import {
  beginPlaying,
  createBoard,
  createGame,
  createSeededRng,
  createShip,
  isCompleteFleet,
  isInBounds,
  nextShipToPlace,
  placeShip,
  randomFleet,
  removeShip,
  shipAt,
  shotAt,
  startBattle,
  type Coord,
  type GameState,
  type Orientation,
  type PlacedShip,
  type PlacementError,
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
  /** The last ship has sunk: a short pause on the verdict before the result screen. */
  | 'ending'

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
  | { type: 'targetLocked'; coord: Coord }
  | { type: 'notice'; code: NoticeCode; coord?: Coord }
  | { type: 'gameOver'; winner: Side }

export type NoticeCode =
  'alreadyShot' | 'placeAllShips' | 'attackedWhileRadar' | 'selectTargetFirst'

export interface SideStats {
  shots: number
  hits: number
}

/** The fleet as the player is arranging it, before the battle starts. */
export interface PlacementDraft {
  ships: PlacedShip[]
  /** The ship that will be placed on the next click, if any. */
  selected: ShipType | null
  orientation: Orientation
}

export interface GameStoreState {
  game: GameState
  placement: PlacementDraft
  turnPhase: TurnPhase
  viewMode: ViewMode
  /** The cell the player has marked to fire at, if any. */
  lockedTarget: Coord | null
  log: LogEvent[]
  stats: Record<Side, SideStats>
  /** The computer shot while the player was looking at the radar. Cleared on the deck. */
  deckAlert: boolean
}

export type LockError = 'not-your-turn' | 'busy' | ShotError

export type LockResult = { ok: true } | { ok: false; reason: LockError }
export type StartBattleResult = { ok: true } | { ok: false; reason: StartError }
export type StartFromDraftResult =
  { ok: true } | { ok: false; reason: StartError | 'incomplete' }
export type PlaceSelectedResult =
  | { ok: true; type: ShipType; complete: boolean }
  | { ok: false; reason: PlacementError | 'no-selection' }

export interface GameStoreActions {
  /** Start over in the placement phase. */
  newGame(seed: number): void
  /** Lock in the player's fleet and set up the computer's. Moves to the coin toss. */
  startBattle(playerShips: readonly PlacedShip[], rng: Rng): StartBattleResult
  /**
   * Start the battle with the fleet from the placement draft. Fails with "incomplete" if
   * a ship is missing. The computer's fleet and who goes first come from the game seed.
   */
  startBattleFromDraft(): StartFromDraftResult
  /** Choose which ship to place next. Choosing one that is already placed lifts it off. */
  selectShip(type: ShipType): void
  /** Turn the selected ship between horizontal and vertical. */
  rotate(): void
  /** Put the selected ship down with its first cell at `origin`. Invalid spots are refused. */
  placeSelected(origin: Coord): PlaceSelectedResult
  /** Lift the ship covering this cell off the board and select it. Returns its type, if any. */
  pickUpAt(coord: Coord): ShipType | null
  /** Replace the whole arrangement with a random valid one. */
  randomizePlacement(rng: Rng): void
  /** Empty the board and start from the first ship again. */
  resetPlacement(): void
  /** Leave the coin toss and begin taking turns. */
  beginPlaying(): void
  /** Throw everything away and go back to the menu. */
  exitToMenu(): void
  setViewMode(mode: ViewMode): void
  /** Mark a cell on the enemy board as the next target. */
  lockTarget(coord: Coord): LockResult
  clearTarget(): void
  addNotice(code: NoticeCode, coord?: Coord): void
  /** Light the warning lamp on the view switch. */
  raiseDeckAlert(): void
  /** Used by the turn controller. */
  setTurnPhase(phase: TurnPhase): void
  /** Used by the turn controller: save a finished shot to the game, the log, and the stats. */
  commitShot(next: GameState, record: ShotRecord): void
}

export type GameStore = GameStoreState & GameStoreActions
export type GameStoreApi = StoreApi<GameStore>

function emptyDraft(): PlacementDraft {
  return { ships: [], selected: 'carrier', orientation: 'H' }
}

function initialState(): GameStoreState {
  return {
    game: { ...createGame(0), phase: 'menu' },
    placement: emptyDraft(),
    turnPhase: 'idle',
    viewMode: 'radar',
    lockedTarget: null,
    log: [],
    stats: { player: { shots: 0, hits: 0 }, ai: { shots: 0, hits: 0 } },
    deckAlert: false,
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

    startBattleFromDraft() {
      const { game, placement } = get()
      if (
        game.phase === 'placement' &&
        !isCompleteFleet({ ...createBoard(), ships: placement.ships })
      ) {
        return { ok: false, reason: 'incomplete' }
      }
      return get().startBattle(placement.ships, createSeededRng(game.seed))
    },

    selectShip(type) {
      if (get().game.phase !== 'placement') return
      const { placement } = get()
      const placed = placement.ships.find((ship) => ship.type === type)
      set({
        placement: placed
          ? {
              ships: placement.ships.filter((ship) => ship !== placed),
              selected: type,
              orientation: placed.orientation,
            }
          : { ...placement, selected: type },
      })
    },

    rotate() {
      if (get().game.phase !== 'placement') return
      set((state) => ({
        placement: {
          ...state.placement,
          orientation: state.placement.orientation === 'H' ? 'V' : 'H',
        },
      }))
    },

    placeSelected(origin) {
      const { game, placement } = get()
      if (game.phase !== 'placement' || placement.selected === null) {
        return { ok: false, reason: 'no-selection' }
      }
      const ship = createShip(
        placement.selected,
        { row: origin.row, col: origin.col },
        placement.orientation,
      )
      const result = placeShip(
        { ...createBoard(), ships: placement.ships },
        ship,
      )
      if (!result.ok) return result
      const next = nextShipToPlace(result.board.ships)
      set({
        placement: { ...placement, ships: result.board.ships, selected: next },
      })
      return { ok: true, type: ship.type, complete: next === null }
    },

    pickUpAt(coord) {
      const { game, placement } = get()
      if (game.phase !== 'placement') return null
      const ship = shipAt({ ...createBoard(), ships: placement.ships }, coord)
      if (ship === undefined) return null
      set({
        placement: {
          ships: removeShip(
            { ...createBoard(), ships: placement.ships },
            ship.type,
          ).ships,
          selected: ship.type,
          orientation: ship.orientation,
        },
      })
      return ship.type
    },

    randomizePlacement(rng) {
      if (get().game.phase !== 'placement') return
      set((state) => ({
        placement: {
          ...state.placement,
          ships: randomFleet(rng),
          selected: null,
        },
      }))
    },

    resetPlacement() {
      if (get().game.phase !== 'placement') return
      set({ placement: emptyDraft() })
    },

    beginPlaying() {
      set((state) => ({ game: beginPlaying(state.game) }))
    },

    exitToMenu() {
      set(initialState())
    },

    setViewMode(mode) {
      set(
        mode === 'deck'
          ? { viewMode: mode, deckAlert: false }
          : { viewMode: mode },
      )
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
        get().addNotice('alreadyShot', coord)
        return { ok: false, reason: 'already-shot' }
      }
      const target = { row: coord.row, col: coord.col }
      set((state) => ({
        lockedTarget: target,
        log: [...state.log, { type: 'targetLocked', coord: target }],
      }))
      return { ok: true }
    },

    clearTarget() {
      set({ lockedTarget: null })
    },

    addNotice(code, coord) {
      const event: LogEvent =
        coord === undefined
          ? { type: 'notice', code }
          : { type: 'notice', code, coord }
      set((state) => ({ log: [...state.log, event] }))
    },

    raiseDeckAlert() {
      set({ deckAlert: true })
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
