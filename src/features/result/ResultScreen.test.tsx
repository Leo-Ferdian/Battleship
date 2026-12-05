// @vitest-environment jsdom
import '../../test/setup'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from '../../app/App'
import { allCoords, createSeededRng, shotAt, type Side } from '../../engine'
import { axeViolations } from '../../test/axe'
import { createTestEnv, renderWithEnv, type TestEnv } from '../../test/render'

/** Play a whole game through the controller, the player shooting cell by cell. */
async function playToTheEnd(env: TestEnv): Promise<void> {
  const { game, services } = env
  await services.controller.startPlay()
  for (const coord of allCoords()) {
    const state = game.getState()
    if (state.game.phase === 'gameOver') return
    if (shotAt(state.game.boards.ai, coord) !== undefined) continue
    game.getState().lockTarget(coord)
    await services.controller.fire()
  }
}

async function endedGame(
  options: { language?: 'id' | 'en'; first?: Side } = {},
) {
  const env = createTestEnv(
    options.language === undefined ? {} : { language: options.language },
  )
  const store = env.game.getState()
  store.newGame(33)
  store.randomizePlacement(createSeededRng(8))
  store.startBattleFromDraft()
  env.game.setState((s) => ({
    game: { ...s.game, turn: options.first ?? 'player' },
  }))
  // Play before anything is drawn: the screen is checked at the end, not shot by shot.
  await playToTheEnd(env)
  return env
}

describe('ResultScreen', () => {
  it('replaces the battle screen at game over and shows the numbers', async () => {
    const env = await endedGame()
    renderWithEnv(<App />, env)

    const heading = await screen.findByRole('heading', { level: 1 })
    expect(['Kemenangan', 'Kekalahan']).toContain(heading.textContent)
    expect(document.activeElement).toBe(heading)
    expect(screen.getByText('Tembakan')).toBeTruthy()
    expect(screen.getByText('Akurasi')).toBeTruthy()
    expect(
      screen.getByRole('group', { name: 'Papan musuh, terbuka' }),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Tembak' })).toBeNull()
  })

  it('shows the enemy board and has no accessibility problems', async () => {
    const env = await endedGame()
    const view = renderWithEnv(<App />, env)
    await screen.findByRole('heading', { level: 1 })
    const cells = view.container.querySelectorAll('[data-row]')
    expect(cells).toHaveLength(100)
    expect(await axeViolations(view.container)).toEqual([])
  })

  it('plays the win or lose jingle once', async () => {
    const env = await endedGame()
    renderWithEnv(<App />, env)
    await screen.findByRole('heading', { level: 1 })
    const jingles = (env.services.sound as unknown as { played: string[] })
      .played
    expect(jingles).toHaveLength(1)
    expect(['win', 'lose']).toContain(jingles[0])
  })

  it('"Main lagi" starts a fresh placement', async () => {
    const env = await endedGame()
    renderWithEnv(<App />, env)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Main lagi' }),
    )
    expect(env.game.getState().game.phase).toBe('placement')
    expect(env.game.getState().log).toEqual([])
    expect(
      screen.getByRole('heading', { level: 1, name: 'Penempatan armada' }),
    ).toBeTruthy()
  })

  it('goes back to the menu', async () => {
    const env = await endedGame()
    renderWithEnv(<App />, env)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Kembali ke menu' }),
    )
    expect(env.game.getState().game.phase).toBe('menu')
  })

  it('speaks English', async () => {
    const env = await endedGame({ language: 'en' })
    renderWithEnv(<App />, env)
    const heading = await screen.findByRole('heading', { level: 1 })
    expect(['Victory', 'Defeat']).toContain(heading.textContent)
    expect(screen.getByRole('button', { name: 'Play again' })).toBeTruthy()
  })
})

describe('from the menu to the battle', () => {
  it('goes through placement and fires a first shot by clicking', async () => {
    const env = createTestEnv()
    const view = renderWithEnv(<App />, env)
    await userEvent.click(screen.getByRole('button', { name: 'Mulai game' }))
    await userEvent.click(screen.getByRole('button', { name: 'Acak' }))
    await userEvent.click(screen.getByRole('button', { name: 'Mulai' }))
    await screen.findByRole('group', { name: 'Radar musuh' })
    await waitFor(() => expect(env.game.getState().turnPhase).toBe('idle'))
    const cell = view.container.querySelector<HTMLButtonElement>(
      '[data-row="0"][data-col="0"]',
    )
    if (cell === null) throw new Error('no cell')
    await userEvent.click(cell)
    await userEvent.click(cell)
    await waitFor(() => expect(env.game.getState().stats.player.shots).toBe(1))
  })
})
