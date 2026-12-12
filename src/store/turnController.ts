import {
  fireShot,
  getAiView,
  randomInt,
  type Coord,
  type FireResult,
  type GameState,
  type Rng,
  type ShotRecord,
  type ShotStrategy,
} from '../engine'
import {
  AbortError,
  isAbortError,
  type AnimationDirector,
  type Effect,
} from '../animation/director'
import {
  AI_THINK_MAX_MS,
  AI_THINK_MIN_MS,
  HANDOFF_MS,
  VERDICT_MS,
} from '../animation/timings'
import type { GameStoreApi, TurnPhase } from './gameStore'

export interface TurnControllerDeps {
  director: AnimationDirector
  rng: Rng
  strategy: ShotStrategy
  store: GameStoreApi
  /** Read at the moment it is needed, so a changed setting applies straight away. */
  getSettings: () => { autoSwitchToDeck: boolean }
}

export interface TurnController {
  /** Play the coin toss, then begin the game. If the computer goes first, it shoots. */
  startPlay(): Promise<void>
  /** Fire at the locked target, then let the computer answer. Ignored if not allowed. */
  fire(): Promise<void>
  /** Stop everything in flight, quietly. Call when leaving the game. */
  cancel(): void
}

type Step = (effect: Effect) => Promise<void>
type PlannedShot = Extract<FireResult, { ok: true }>

/**
 * Runs the sequence of a turn: work out the result first, play the animations, and only
 * then save the result. Everything it needs is passed in, so tests can use an instant
 * director and play a whole game in milliseconds.
 */
export function createTurnController(deps: TurnControllerDeps): TurnController {
  const { director, rng, strategy, store, getSettings } = deps
  let runId = 0

  const game = (): GameState => store.getState().game
  const setPhase = (phase: TurnPhase): void =>
    store.getState().setTurnPhase(phase)

  /**
   * Run one sequence. `step` plays an effect and then checks the run was not cancelled
   * meanwhile, so a cancelled sequence stops before it changes anything.
   */
  async function run(task: (step: Step) => Promise<void>): Promise<void> {
    const id = runId
    const step: Step = async (effect) => {
      await director.play(effect)
      if (id !== runId) throw new AbortError()
    }
    try {
      await task(step)
    } catch (error) {
      if (!isAbortError(error)) throw error
    }
  }

  /** Save a planned shot, play the sinking if there was one. Returns true if the game ended. */
  async function commit(step: Step, planned: PlannedShot): Promise<boolean> {
    const { state: next, record } = planned
    store.getState().commitShot(next, record)
    if (record.sunk !== undefined) {
      setPhase('sinking')
      await step({ kind: 'sink', ship: record.sunk, by: record.by })
      await step({ kind: 'banner', ship: record.sunk.type, by: record.by })
    }
    if (next.phase === 'gameOver') {
      setPhase('ending')
      await step({ kind: 'wait', ms: VERDICT_MS })
      setPhase('idle')
      return true
    }
    return false
  }

  /** The missile and the impact, shared by both sides. */
  async function shoot(
    step: Step,
    coord: Coord,
    record: ShotRecord,
  ): Promise<void> {
    setPhase('firing')
    await step({ kind: 'missile', coord, by: record.by })
    setPhase('impact')
    await step({
      kind: record.outcome === 'miss' ? 'miss' : 'hit',
      coord,
      by: record.by,
    })
  }

  async function aiTurn(step: Step): Promise<void> {
    setPhase('aiThinking')
    const thinkMs =
      AI_THINK_MIN_MS + randomInt(rng, AI_THINK_MAX_MS - AI_THINK_MIN_MS + 1)
    await step({ kind: 'wait', ms: thinkMs })

    const coord = strategy(getAiView(game()), rng)
    const planned = fireShot(game(), 'ai', coord)
    if (!planned.ok) {
      throw new Error(`The computer chose an illegal shot: ${planned.reason}`)
    }

    await shoot(step, coord, planned.record)
    // Attacked while looking at the radar: tell the player in the log.
    const { autoSwitchToDeck } = getSettings()
    if (!autoSwitchToDeck && store.getState().viewMode === 'radar') {
      store.getState().addNotice('attackedWhileRadar')
      store.getState().raiseDeckAlert()
    }
    if (await commit(step, planned)) return

    if (autoSwitchToDeck) store.getState().setViewMode('radar')
    setPhase('idle')
  }

  async function handoffToAi(step: Step): Promise<void> {
    setPhase('handoff')
    if (getSettings().autoSwitchToDeck) store.getState().setViewMode('deck')
    await step({ kind: 'wait', ms: HANDOFF_MS })
    await aiTurn(step)
  }

  return {
    async startPlay() {
      const state = store.getState()
      if (state.game.phase !== 'coinToss' || state.turnPhase !== 'idle') return
      setPhase('handoff') // blocks player input during the coin toss
      await run(async (step) => {
        const first = game().turn
        await step({ kind: 'coin', first })
        store.getState().beginPlaying()
        if (first === 'ai') {
          await handoffToAi(step)
        } else {
          setPhase('idle')
        }
      })
    },

    async fire() {
      const state = store.getState()
      const coord = state.lockedTarget
      if (
        coord === null ||
        state.game.phase !== 'playing' ||
        state.game.turn !== 'player' ||
        state.turnPhase !== 'idle'
      ) {
        return
      }
      const planned = fireShot(state.game, 'player', coord)
      if (!planned.ok) {
        state.clearTarget()
        return
      }

      setPhase('locking') // from here on, further input is ignored
      await run(async (step) => {
        await step({ kind: 'lock', coord, by: 'player' })
        await shoot(step, coord, planned.record)
        if (await commit(step, planned)) return
        await handoffToAi(step)
      })
    },

    cancel() {
      runId++
      director.cancelAll()
    },
  }
}
