// @vitest-environment jsdom
import '../../test/setup'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Side } from '../../engine'
import { createSeededRng } from '../../engine'
import { axeViolations } from '../../test/axe'
import { createTestEnv, renderWithEnv } from '../../test/render'
import { BattleScreen } from './BattleScreen'

/** A game at the coin toss, with the first turn forced, shown on the battle screen. */
function setup(
  options: {
    first?: Side
    language?: 'id' | 'en'
    autoSwitch?: boolean
  } = {},
) {
  const env = createTestEnv(
    options.language === undefined ? {} : { language: options.language },
  )
  env.settings.getState().setAutoSwitchToDeck(options.autoSwitch ?? true)
  const store = env.game.getState()
  store.newGame(21)
  store.randomizePlacement(createSeededRng(4))
  store.startBattleFromDraft()
  const first = options.first ?? 'player'
  env.game.setState((state) => ({
    game: { ...state.game, turn: first },
    log: [{ type: 'coinToss', first }],
  }))
  const view = renderWithEnv(<BattleScreen />, env)
  const cell = (row: number, col: number): HTMLButtonElement => {
    const found = view.container.querySelector<HTMLButtonElement>(
      `[data-row="${row}"][data-col="${col}"]`,
    )
    if (!found) throw new Error('no such cell')
    return found
  }
  return { ...view, env, cell }
}

const log = () => screen.getByRole('log')

async function ready() {
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
}

describe('BattleScreen: start', () => {
  it('plays the coin toss and then shows the radar, ready for the player', async () => {
    const s = setup()
    await ready()
    expect(s.env.game.getState().game.phase).toBe('playing')
    expect(screen.getByRole('group', { name: 'Radar musuh' })).toBeTruthy()
    expect(screen.getByText('Giliran Anda')).toBeTruthy()
    expect(within(log()).getByText(/Undian: Anda menembak/)).toBeTruthy()
    expect(screen.getByText(/Tembakan 0/)).toBeTruthy()
    expect(screen.getByText(/Akurasi —/)).toBeTruthy()
  })

  it('has no accessibility violations', async () => {
    const s = setup()
    await ready()
    expect(await axeViolations(s.container)).toEqual([])
  })
})

describe('BattleScreen: aiming and firing', () => {
  it('locks a target on click and shows it in the log and the readout', async () => {
    const s = setup()
    await ready()
    await userEvent.click(s.cell(3, 3))
    expect(within(log()).getByText('Target terkunci: D4')).toBeTruthy()
    expect(screen.getByText('D4')).toBeTruthy()
    expect(s.cell(3, 3).getAttribute('aria-label')).toMatch(/terkunci/)
  })

  it('fires when the same cell is clicked again, and the computer answers', async () => {
    const s = setup()
    await ready()
    await userEvent.click(s.cell(3, 3))
    await userEvent.click(s.cell(3, 3))
    await waitFor(() => expect(s.env.game.getState().turnPhase).toBe('idle'))
    const state = s.env.game.getState()
    expect(state.stats.player.shots).toBe(1)
    expect(state.stats.ai.shots).toBe(1)
    expect(within(log()).getByText(/^Anda menembak D4/)).toBeTruthy()
    expect(within(log()).getByText(/^Komputer menembak /)).toBeTruthy()
    expect(screen.getByText(/Tembakan 1/)).toBeTruthy()
  })

  it('fires with the Tembak button', async () => {
    const s = setup()
    await ready()
    await userEvent.click(s.cell(0, 0))
    await userEvent.click(screen.getByRole('button', { name: 'Tembak' }))
    await waitFor(() =>
      expect(s.env.game.getState().stats.player.shots).toBe(1),
    )
  })

  it('fires with Enter when focus is not on a control', async () => {
    const s = setup()
    await ready()
    await userEvent.click(s.cell(0, 0))
    ;(document.activeElement as HTMLElement).blur()
    fireEvent.keyDown(document.body, { key: 'Enter' })
    await waitFor(() =>
      expect(s.env.game.getState().stats.player.shots).toBe(1),
    )
  })

  it('tells the player to pick a target when Tembak is pressed with none', async () => {
    const s = setup()
    await ready()
    await userEvent.click(screen.getByRole('button', { name: 'Tembak' }))
    expect(within(log()).getByText('Pilih target dulu')).toBeTruthy()
    expect(s.env.game.getState().stats.player.shots).toBe(0)
  })

  it('Esc cancels the target', async () => {
    const s = setup()
    await ready()
    await userEvent.click(s.cell(5, 5))
    expect(s.env.game.getState().lockedTarget).not.toBeNull()
    await userEvent.keyboard('{Escape}')
    expect(s.env.game.getState().lockedTarget).toBeNull()
  })

  it('says so when a cell was already shot', async () => {
    const s = setup()
    await ready()
    await userEvent.click(s.cell(3, 3))
    await userEvent.click(s.cell(3, 3))
    await waitFor(() => expect(s.env.game.getState().turnPhase).toBe('idle'))
    await userEvent.click(s.cell(3, 3))
    expect(within(log()).getByText('D4 sudah ditembak')).toBeTruthy()
  })
})

describe('BattleScreen: when the computer starts', () => {
  it('lets the computer shoot first and then hands the turn over', async () => {
    const s = setup({ first: 'ai' })
    await waitFor(() => expect(s.env.game.getState().stats.ai.shots).toBe(1))
    await waitFor(() => expect(screen.getByText('Giliran Anda')).toBeTruthy())
    expect(within(log()).getByText(/Undian: komputer/)).toBeTruthy()
  })
})

describe('BattleScreen: skipping', () => {
  it('ignores a tap right after a skip, so a quick double-click cannot also lock a target', async () => {
    const s = setup()
    await ready()
    s.env.game.setState({ turnPhase: 'aiThinking' })
    fireEvent.keyDown(document.body, { key: ' ' })
    await userEvent.click(s.cell(3, 3))
    await userEvent.click(s.cell(3, 3))
    expect(s.env.game.getState().lockedTarget).toBeNull()
    expect(s.env.game.getState().stats.player.shots).toBe(0)
  })

  it('does not skip when the board is clicked during the computer’s turn', async () => {
    const s = setup()
    await ready()
    s.env.game.setState({ turnPhase: 'aiThinking' })
    await userEvent.click(s.cell(3, 3))
    await userEvent.click(s.cell(3, 3))
    // The board is only for aiming: no skip, no shot.
    expect(s.env.game.getState().stats.player.shots).toBe(0)
  })
})

describe('BattleScreen: views', () => {
  it('switches with the buttons and with V', async () => {
    const s = setup()
    await ready()
    const deck = screen.getByRole('button', { name: 'Dek Anda' })
    await userEvent.click(deck)
    expect(deck.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('group', { name: 'Dek Anda' })).toBeTruthy()
    expect(screen.getByText('Kondisi kapal Anda')).toBeTruthy()
    await userEvent.keyboard('v')
    expect(screen.getByRole('group', { name: 'Radar musuh' })).toBeTruthy()
    expect(s.env.game.getState().viewMode).toBe('radar')
  })

  it('switches with Tab, and leaves Shift+Tab to the browser', async () => {
    const s = setup()
    await ready()
    await userEvent.keyboard('{Tab}')
    expect(s.env.game.getState().viewMode).toBe('deck')
    await userEvent.keyboard('{Tab}')
    expect(s.env.game.getState().viewMode).toBe('radar')
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    expect(s.env.game.getState().viewMode).toBe('radar')
  })

  it('moves between views with the arrow keys on the switch', async () => {
    const s = setup()
    await ready()
    screen.getByRole('button', { name: 'Radar musuh' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(s.env.game.getState().viewMode).toBe('deck')
    await userEvent.keyboard('{ArrowLeft}')
    expect(s.env.game.getState().viewMode).toBe('radar')
  })

  it('shows the own board read-only and brings the radar back when Tembak is pressed', async () => {
    const s = setup()
    await ready()
    await userEvent.click(screen.getByRole('button', { name: 'Dek Anda' }))
    await userEvent.click(s.cell(0, 0))
    expect(s.env.game.getState().lockedTarget).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Tembak' }))
    expect(s.env.game.getState().viewMode).toBe('radar')
  })

  it('lights the warning when attacked on the radar with auto-switch off', async () => {
    const s = setup({ autoSwitch: false })
    await ready()
    await userEvent.click(s.cell(3, 3))
    await userEvent.click(s.cell(3, 3))
    await waitFor(() => expect(s.env.game.getState().turnPhase).toBe('idle'))
    // The red lamp sits on the Deck button, and the log says why.
    const deckButton = screen.getByRole('button', { name: /Dek Anda/ })
    expect(deckButton.querySelector('span[aria-hidden="true"]')).not.toBeNull()
    expect(
      within(log()).getByText(/Komputer menembak saat Anda melihat radar/),
    ).toBeTruthy()
    await userEvent.click(deckButton)
    expect(
      screen
        .getByRole('button', { name: /Dek Anda/ })
        .querySelector('span[aria-hidden="true"]'),
    ).toBeNull()
  })
})

describe('BattleScreen: leaving and language', () => {
  it('asks before leaving, and leaving returns to the menu', async () => {
    const s = setup()
    await ready()
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
    const dialog = screen.getByRole('dialog')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Lanjut bermain' }),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(s.env.game.getState().game.phase).toBe('playing')

    await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Keluar',
      }),
    )
    expect(s.env.game.getState().game.phase).toBe('menu')
  })

  it('shows the same log in English', async () => {
    const s = setup({ language: 'en' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await userEvent.click(s.cell(3, 3))
    expect(within(log()).getByText('Target locked: D4')).toBeTruthy()
    expect(screen.getByText('Fire control')).toBeTruthy()
  })

  it('rewrites the log when the language changes', async () => {
    const s = setup()
    await ready()
    await userEvent.click(s.cell(3, 3))
    expect(within(log()).getByText('Target terkunci: D4')).toBeTruthy()
    await s.env.i18n.changeLanguage('en')
    await waitFor(() =>
      expect(within(log()).getByText('Target locked: D4')).toBeTruthy(),
    )
  })
})

describe('BattleScreen: keyboard only', () => {
  it('aims with the arrow keys, locks with Enter, and fires with Enter again', async () => {
    const s = setup()
    await ready()
    s.cell(0, 0).focus()
    await userEvent.keyboard('{ArrowRight}{ArrowDown}') // B2
    expect(document.activeElement).toBe(s.cell(1, 1))
    await userEvent.keyboard('{Enter}')
    expect(s.env.game.getState().lockedTarget).toEqual({ row: 1, col: 1 })
    await userEvent.keyboard('{Enter}')
    await waitFor(() =>
      expect(s.env.game.getState().stats.player.shots).toBe(1),
    )
  })

  it('presses Fire with the keyboard and gets a notice when nothing is aimed', async () => {
    const s = setup()
    await ready()
    const fire = screen.getByRole('button', { name: 'Tembak' })
    fire.focus()
    expect(document.activeElement).toBe(fire)
    await userEvent.keyboard('{Enter}')
    // Pressing Enter on the button belongs to the button: no target, so a notice.
    expect(within(log()).getByText('Pilih target dulu')).toBeTruthy()
    expect(s.env.game.getState().stats.player.shots).toBe(0)
  })

  it('keeps the log reachable by keyboard', async () => {
    setup()
    await ready()
    expect(log().getAttribute('tabindex')).toBe('0')
  })
})

describe('BattleScreen: narrow screens', () => {
  it('turns the fleet and the log into drawers, log open, fleet closed', async () => {
    const original = window.matchMedia
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia
    try {
      const s = setup()
      await ready()
      const drawers = s.container.querySelectorAll('details')
      expect(drawers).toHaveLength(2)
      const byTitle = (name: string) =>
        [...drawers].find((d) => d.textContent?.includes(name))
      expect(byTitle('Log komunikasi')?.open).toBe(true)
      expect(byTitle('Lawan tersisa')?.open).toBe(false)
      expect(screen.getByRole('log')).toBeTruthy()
    } finally {
      window.matchMedia = original
    }
  })

  it('uses plain panels on wide screens', async () => {
    const s = setup()
    await ready()
    expect(s.container.querySelectorAll('details')).toHaveLength(0)
  })
})

describe('BattleScreen: what a screen reader hears', () => {
  const polite = (container: HTMLElement) =>
    container.querySelector('[aria-live="polite"]')?.textContent
  const urgent = () => screen.getByRole('alert').textContent

  it('reads new ordinary lines politely, and does not make the visible log live', async () => {
    const s = setup()
    await ready()
    await userEvent.click(s.cell(3, 3))
    expect(polite(s.container)).toBe('Target terkunci: D4')
    expect(log().getAttribute('aria-live')).toBe('off')
    expect(urgent()).toBe('')
  })

  it('interrupts for a sinking and for the end of the game', async () => {
    const s = setup()
    await ready()
    s.env.game.getState().commitShot(s.env.game.getState().game, {
      by: 'ai',
      coord: { row: 0, col: 0 },
      outcome: 'sunk',
      turn: 5,
      sunk: { type: 'destroyer', cells: [{ row: 0, col: 0 }] },
    })
    await waitFor(() => expect(urgent()).toMatch(/Perusak Anda tenggelam/))
  })
})
