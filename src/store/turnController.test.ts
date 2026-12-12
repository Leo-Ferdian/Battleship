import { describe, expect, it } from 'vitest'
import {
  allCoords,
  huntTargetStrategy,
  isFleetSunk,
  createSeededRng,
  randomFleet,
  shipAt,
  shotAt,
  shuffle,
  type Coord,
  type ShotStrategy,
} from '../engine'
import {
  AbortError,
  createInstantDirector,
  type AnimationDirector,
  type Effect,
} from '../animation/director'
import { createGameStore, type GameStoreApi, type TurnPhase } from './gameStore'
import { createTurnController, type TurnController } from './turnController'

interface Setup {
  store: GameStoreApi
  controller: TurnController
  director: ReturnType<typeof createInstantDirector>
  rng: ReturnType<typeof createSeededRng>
}

function setup(
  seed: number,
  options: {
    autoSwitch?: boolean
    strategy?: ShotStrategy
    director?: AnimationDirector
  } = {},
): Setup {
  const rng = createSeededRng(seed)
  const store = createGameStore()
  const director = createInstantDirector()
  store.getState().newGame(seed)
  const started = store.getState().startBattle(randomFleet(rng), rng)
  if (!started.ok) throw new Error('setup failed')
  const controller = createTurnController({
    director: options.director ?? director,
    rng,
    strategy: options.strategy ?? huntTargetStrategy,
    store,
    getSettings: () => ({ autoSwitchToDeck: options.autoSwitch ?? true }),
  })
  return { store, controller, director, rng }
}

/** Find a seed where the player or the computer goes first. */
function setupWhere(first: 'player' | 'ai', options = {}): Setup {
  for (let seed = 0; ; seed++) {
    const s = setup(seed, options)
    if (s.store.getState().game.turn === first) return s
  }
}

function emptyWaterCell(store: GameStoreApi): Coord {
  const board = store.getState().game.boards.ai
  const cell = allCoords().find((c) => shipAt(board, c) === undefined)
  if (!cell) throw new Error('no empty cell')
  return cell
}

/** A director whose effects wait until the test releases or cancels them. */
function manualDirector(honourCancel: boolean) {
  const pending: { resolve(): void; reject(error: Error): void }[] = []
  const director: AnimationDirector & {
    releaseAll(): void
    readonly count: number
  } = {
    play() {
      return new Promise<void>((resolve, reject) =>
        pending.push({ resolve, reject }),
      )
    },
    cancelAll() {
      if (!honourCancel) return
      for (const item of pending.splice(0)) item.reject(new AbortError())
    },
    skip() {
      // Not needed by these tests.
    },
    fastForward() {
      // Not needed by these tests.
    },
    releaseAll() {
      for (const item of pending.splice(0)) item.resolve()
    },
    get count() {
      return pending.length
    },
  }
  return director
}

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

describe('turnController: one round', () => {
  it('plays the effects in order for a player miss, then the computer answers', async () => {
    const { store, controller, director } = setupWhere('player')
    await controller.startPlay()
    const before = director.played.length

    const target = emptyWaterCell(store)
    store.getState().lockTarget(target)
    await controller.fire()

    const kinds = director.played.slice(before).map((effect) => effect.kind)
    expect(kinds.slice(0, 4)).toEqual(['lock', 'missile', 'miss', 'wait'])
    expect(kinds.slice(4, 7)).toEqual([
      'wait',
      'missile',
      expect.stringMatching(/hit|miss/),
    ])
    expect(store.getState().stats.player.shots).toBe(1)
    expect(store.getState().stats.ai.shots).toBe(1)
    expect(store.getState().game.turn).toBe('player')
    expect(store.getState().turnPhase).toBe('idle')
    expect(store.getState().lockedTarget).toBeNull()
  })

  it('does not save the shot until its animation has played', async () => {
    const director = manualDirector(true)
    const { store, controller } = setupWhere('player', { director })
    const start = controller.startPlay()
    director.releaseAll() // coin toss
    await start

    store.getState().lockTarget(emptyWaterCell(store))
    const firing = controller.fire()
    expect(store.getState().turnPhase).toBe('locking')
    director.releaseAll()
    await tick()
    expect(store.getState().turnPhase).toBe('firing')
    director.releaseAll()
    await tick()
    expect(store.getState().turnPhase).toBe('impact')
    expect(store.getState().stats.player.shots).toBe(0) // still not saved
    director.releaseAll()
    await tick()
    expect(store.getState().stats.player.shots).toBe(1) // saved after the impact
    controller.cancel()
    await firing
  })

  it('plays the sinking and the banner when a ship goes down', async () => {
    // Find a game where the player's very first shot is on a destroyer-sized sink by
    // shooting every ship cell of the destroyer.
    const { store, controller, director } = setupWhere('player')
    await controller.startPlay()
    const board = store.getState().game.boards.ai
    const destroyer = board.ships.find((ship) => ship.type === 'destroyer')!
    const cells: Coord[] =
      destroyer.orientation === 'H'
        ? [
            destroyer.origin,
            { row: destroyer.origin.row, col: destroyer.origin.col + 1 },
          ]
        : [
            destroyer.origin,
            { row: destroyer.origin.row + 1, col: destroyer.origin.col },
          ]
    for (const cell of cells) {
      store.getState().lockTarget(cell)
      await controller.fire()
    }
    const kinds = director.played.map((e: Effect) => e.kind)
    expect(kinds).toContain('sink')
    expect(kinds).toContain('banner')
    expect(
      store
        .getState()
        .log.some((e) => e.type === 'shot' && e.shipType === 'destroyer'),
    ).toBe(true)
  })

  it('records the phases of a turn in order', async () => {
    const { store, controller } = setupWhere('player')
    await controller.startPlay()
    const seen: TurnPhase[] = []
    store.subscribe((state, previous) => {
      if (state.turnPhase !== previous.turnPhase) seen.push(state.turnPhase)
    })
    store.getState().lockTarget(emptyWaterCell(store))
    await controller.fire()
    expect(seen).toEqual([
      'locking',
      'firing',
      'impact',
      'handoff',
      'aiThinking',
      'firing',
      'impact',
      'idle',
    ])
  })
})

describe('turnController: input rules', () => {
  it('ignores fire without a locked target', async () => {
    const { store, controller, director } = setupWhere('player')
    await controller.startPlay()
    const before = director.played.length
    await controller.fire()
    expect(director.played.length).toBe(before)
    expect(store.getState().stats.player.shots).toBe(0)
  })

  it('ignores a second fire while the first is running', async () => {
    const { store, controller } = setupWhere('player')
    await controller.startPlay()
    store.getState().lockTarget(emptyWaterCell(store))
    await Promise.all([controller.fire(), controller.fire()])
    expect(store.getState().stats.player.shots).toBe(1)
    expect(store.getState().stats.ai.shots).toBe(1)
  })

  it('ignores fire before the game is playing', async () => {
    const { store, controller } = setupWhere('player')
    store.setState({ lockedTarget: { row: 0, col: 0 } })
    await controller.fire()
    expect(store.getState().stats.player.shots).toBe(0)
  })

  it('ignores fire on the computer’s turn', async () => {
    const { store, controller } = setupWhere('player')
    await controller.startPlay()
    store.setState({
      lockedTarget: { row: 0, col: 0 },
      game: { ...store.getState().game, turn: 'ai' },
    })
    await controller.fire()
    expect(store.getState().stats.player.shots).toBe(0)
  })

  it('drops a locked target that can no longer be fired at', async () => {
    const { store, controller } = setupWhere('player')
    await controller.startPlay()
    store.setState({ lockedTarget: { row: 20, col: 20 } })
    await controller.fire()
    expect(store.getState().lockedTarget).toBeNull()
    expect(store.getState().stats.player.shots).toBe(0)
  })

  it('ignores startPlay outside the coin toss or while already starting', async () => {
    const { store, controller, director } = setupWhere('player')
    await Promise.all([controller.startPlay(), controller.startPlay()])
    expect(director.played.filter((e) => e.kind === 'coin')).toHaveLength(1)
    await controller.startPlay()
    expect(director.played.filter((e) => e.kind === 'coin')).toHaveLength(1)
    expect(store.getState().game.phase).toBe('playing')
  })
})

describe('turnController: who goes first', () => {
  it('lets the player move straight away when the player is first', async () => {
    const { store, controller } = setupWhere('player')
    await controller.startPlay()
    expect(store.getState().game.phase).toBe('playing')
    expect(store.getState().turnPhase).toBe('idle')
    expect(store.getState().stats.ai.shots).toBe(0)
  })

  it('lets the computer shoot first, then hands over', async () => {
    const { store, controller } = setupWhere('ai')
    await controller.startPlay()
    expect(store.getState().stats.ai.shots).toBe(1)
    expect(store.getState().game.turn).toBe('player')
    expect(store.getState().turnPhase).toBe('idle')
  })
})

describe('turnController: view switching', () => {
  it('switches to the deck for the computer’s turn and back afterwards', async () => {
    const { store, controller } = setupWhere('player', { autoSwitch: true })
    await controller.startPlay()
    const views: string[] = []
    store.subscribe((state, previous) => {
      if (state.viewMode !== previous.viewMode) views.push(state.viewMode)
    })
    store.getState().lockTarget(emptyWaterCell(store))
    await controller.fire()
    expect(views).toEqual(['deck', 'radar'])
  })

  it('warns in the log when attacked while on the radar with auto-switch off', async () => {
    const { store, controller } = setupWhere('player', { autoSwitch: false })
    await controller.startPlay()
    store.getState().lockTarget(emptyWaterCell(store))
    await controller.fire()
    expect(store.getState().viewMode).toBe('radar')
    expect(store.getState().deckAlert).toBe(true)
    expect(
      store
        .getState()
        .log.some(
          (e) => e.type === 'notice' && e.code === 'attackedWhileRadar',
        ),
    ).toBe(true)
  })

  it('does not warn when the player is already looking at the deck', async () => {
    const { store, controller } = setupWhere('player', { autoSwitch: false })
    await controller.startPlay()
    store.getState().setViewMode('deck')
    store.getState().lockTarget(emptyWaterCell(store))
    await controller.fire()
    expect(store.getState().log.some((e) => e.type === 'notice')).toBe(false)
    expect(store.getState().deckAlert).toBe(false)
  })
})

describe('turnController: cancelling', () => {
  it('stops quietly and saves nothing when the director honours cancel', async () => {
    const director = manualDirector(true)
    const { store, controller } = setupWhere('player', { director })
    const start = controller.startPlay()
    director.releaseAll()
    await start
    store.getState().lockTarget(emptyWaterCell(store))
    const firing = controller.fire()
    await tick()
    controller.cancel()
    await expect(firing).resolves.toBeUndefined()
    expect(store.getState().stats.player.shots).toBe(0)
  })

  it('also stops when the director ignores cancel and finishes anyway', async () => {
    const director = manualDirector(false)
    const { store, controller } = setupWhere('player', { director })
    const start = controller.startPlay()
    director.releaseAll()
    await start
    store.getState().lockTarget(emptyWaterCell(store))
    const firing = controller.fire()
    await tick()
    controller.cancel()
    director.releaseAll()
    await tick()
    director.releaseAll()
    await expect(firing).resolves.toBeUndefined()
    expect(store.getState().stats.player.shots).toBe(0)
    expect(director.count).toBe(0)
  })

  it('lets a new game run normally after a cancel', async () => {
    const { store, controller } = setupWhere('player')
    controller.cancel()
    await controller.startPlay()
    store.getState().lockTarget(emptyWaterCell(store))
    await controller.fire()
    expect(store.getState().stats.player.shots).toBe(1)
  })

  it('cancelling during the coin toss stops it quietly', async () => {
    const director = manualDirector(true)
    const { store, controller } = setupWhere('player', { director })
    const start = controller.startPlay()
    await tick()
    controller.cancel()
    await expect(start).resolves.toBeUndefined()
    expect(store.getState().game.phase).toBe('coinToss')
  })
})

describe('turnController: errors', () => {
  it('reports a computer that picks an illegal shot', async () => {
    const { store, controller } = setupWhere('player', {
      strategy: () => ({ row: 99, col: 99 }),
    })
    await controller.startPlay()
    store.getState().lockTarget(emptyWaterCell(store))
    await expect(controller.fire()).rejects.toThrow(/illegal shot/)
  })
})

describe('turnController: a whole game', () => {
  it('runs from placement to game over without a UI', async () => {
    for (let seed = 0; seed < 25; seed++) {
      const { store, controller, rng } = setup(seed)
      await controller.startPlay()

      const queue = shuffle(rng, allCoords())
      let guard = 0
      while (store.getState().game.phase === 'playing' && guard++ < 300) {
        const next = queue.pop()!
        if (shotAt(store.getState().game.boards.ai, next) !== undefined)
          continue
        const locked = store.getState().lockTarget(next)
        if (!locked.ok) throw new Error(`lock failed: ${locked.reason}`)
        await controller.fire()
      }

      const { game, stats, log } = store.getState()
      expect(game.phase).toBe('gameOver')
      expect(game.winner).not.toBeNull()
      expect(
        isFleetSunk(game.boards[game.winner === 'player' ? 'ai' : 'player']),
      ).toBe(true)
      expect(stats.player.shots + stats.ai.shots).toBe(
        game.boards.player.incoming.length + game.boards.ai.incoming.length,
      )
      expect(log.at(-1)).toEqual({ type: 'gameOver', winner: game.winner })
      expect(store.getState().turnPhase).toBe('idle')
    }
  })

  it('holds on an ending phase after the last ship sinks, then goes idle', async () => {
    const { store, controller, rng } = setup(3)
    await controller.startPlay()
    const seen: string[] = []
    store.subscribe((state, previous) => {
      if (state.turnPhase !== previous.turnPhase) seen.push(state.turnPhase)
    })
    const queue = shuffle(rng, allCoords())
    let guard = 0
    while (store.getState().game.phase === 'playing' && guard++ < 300) {
      const next = queue.pop()!
      if (shotAt(store.getState().game.boards.ai, next) !== undefined) continue
      store.getState().lockTarget(next)
      await controller.fire()
    }
    expect(seen).toContain('ending')
    expect(seen.at(-1)).toBe('idle')
    expect(seen.lastIndexOf('ending')).toBe(seen.length - 2)
  })
})
