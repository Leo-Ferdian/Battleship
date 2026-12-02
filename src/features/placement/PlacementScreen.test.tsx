// @vitest-environment jsdom
import '../../test/setup'
import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSeededRng } from '../../engine'
import { axeViolations } from '../../test/axe'
import { createTestEnv, renderWithEnv, type TestEnv } from '../../test/render'
import { PlacementScreen } from './PlacementScreen'

function setup(options: { language?: 'id' | 'en' } = {}) {
  const env = createTestEnv(options)
  env.game.getState().newGame(11)
  const view = renderWithEnv(
    <PlacementScreen createRng={() => createSeededRng(3)} />,
    env,
  )
  const cell = (row: number, col: number): HTMLButtonElement => {
    const found = view.container.querySelector<HTMLButtonElement>(
      `[data-row="${row}"][data-col="${col}"]`,
    )
    if (!found) throw new Error('no such cell')
    return found
  }
  return {
    ...view,
    cell,
    draft: () => env.game.getState().placement,
    game: () => env.game.getState().game,
  }
}

const counter = (n: number) => screen.getByText(`Terpasang: ${n}/5`)
const click = (row: number, col: number, s: ReturnType<typeof setup>) =>
  userEvent.click(s.cell(row, col))

describe('PlacementScreen: layout', () => {
  it('shows the five ships, with the carrier selected, and an empty board', () => {
    const s = setup()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Penempatan armada' }),
    ).toBeTruthy()
    expect(s.container.querySelectorAll('[data-row]')).toHaveLength(100)
    const carrier = screen.getByRole('button', { name: /Kapal Induk \(5\)/ })
    expect(carrier.getAttribute('aria-pressed')).toBe('true')
    expect(carrier.textContent).toContain('Dipilih')
    expect(
      screen.getByRole('button', { name: /Perusak \(2\)/ }).textContent,
    ).toContain('Belum dipasang')
    counter(0)
    expect(s.draft().ships).toEqual([])
  })

  it('has Rotate, Random, Reset, and a Start button that is never disabled', () => {
    setup()
    for (const name of [/Rotasi/, 'Acak', 'Reset', 'Mulai']) {
      expect(screen.getByRole('button', { name })).toHaveProperty(
        'disabled',
        false,
      )
    }
  })
})

describe('PlacementScreen: placing ships', () => {
  it('places the selected ship on click and moves on to the next', async () => {
    const s = setup()
    await click(0, 0, s)
    expect(s.draft().ships).toHaveLength(1)
    counter(1)
    expect(
      screen
        .getByRole('button', { name: /Kapal Perang \(4\)/ })
        .getAttribute('aria-pressed'),
    ).toBe('true')
    expect(
      screen.getByRole('button', { name: /Kapal Induk \(5\)/ }).textContent,
    ).toContain('Terpasang')
    expect(screen.getByText('Kapal Induk terpasang di A1.')).toBeTruthy()
  })

  it('refuses a ship that would go off the board, and saves nothing', async () => {
    const s = setup()
    await click(0, 8, s)
    expect(s.draft().ships).toEqual([])
    expect(screen.getByText(/Kapal keluar dari papan/)).toBeTruthy()
  })

  it('refuses a ship that would overlap another, and saves nothing', async () => {
    const s = setup()
    await click(1, 0, s) // carrier across row 2, columns A-E
    await userEvent.keyboard('r') // battleship now vertical
    await click(0, 2, s) // would cover C1-C4, crossing the carrier at C2
    expect(s.draft().ships).toHaveLength(1)
    expect(screen.getByText(/Kapal menumpuk kapal lain/)).toBeTruthy()
  })

  it('says when every ship is placed and nothing is left to place', async () => {
    const s = setup()
    for (let row = 0; row < 5; row++) await click(row, 0, s)
    counter(5)
    expect(screen.getByText('Semua kapal terpasang. Tekan Mulai.')).toBeTruthy()
    await click(8, 8, s) // nothing selected any more
    expect(s.draft().ships).toHaveLength(5)
    expect(screen.getByText('Semua kapal terpasang. Tekan Mulai.')).toBeTruthy()
  })
})

describe('PlacementScreen: preview', () => {
  it('follows the pointer: green where it fits, red where it does not', async () => {
    const s = setup()
    expect(screen.getByText(/Arahkan ke papan/)).toBeTruthy()
    await userEvent.hover(s.cell(3, 3))
    expect(
      screen.getByText(
        'Pratinjau: Kapal Induk di D4, mendatar: bisa ditempatkan',
      ),
    ).toBeTruthy()
    expect(s.container.querySelector('[data-preview="valid"]')).not.toBeNull()

    await userEvent.hover(s.cell(3, 8))
    expect(screen.getByText(/keluar dari papan/)).toBeTruthy()
    expect(s.container.querySelector('[data-preview="invalid"]')).not.toBeNull()

    await userEvent.unhover(s.cell(3, 8))
    expect(s.container.querySelector('[data-preview]')).toBeNull()
  })

  it('says an overlap in words as well as in colour', async () => {
    const s = setup()
    await click(1, 0, s)
    await userEvent.hover(s.cell(0, 2)) // battleship, horizontal: C1-F1, fine
    expect(screen.getByText(/bisa ditempatkan/)).toBeTruthy()
    await userEvent.keyboard('r')
    await userEvent.hover(s.cell(1, 6)) // vertical from G2 down: fits
    expect(screen.getByText(/bisa ditempatkan/)).toBeTruthy()
    await userEvent.hover(s.cell(0, 3)) // vertical, crosses the carrier
    expect(screen.getByText(/menumpuk kapal lain/)).toBeTruthy()
  })

  it('shows no preview over a placed ship, and offers to lift it', async () => {
    const s = setup()
    await click(0, 0, s)
    await userEvent.hover(s.cell(0, 2))
    expect(screen.getByText(/ada kapal, klik untuk mengangkatnya/)).toBeTruthy()
    expect(s.container.querySelector('[data-preview]')).toBeNull()
  })

  it('has nothing to preview when no ship is selected', async () => {
    const s = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Acak' }))
    await userEvent.hover(s.cell(9, 9))
    // A random fleet could cover J10; pick a cell and accept either honest message.
    expect(
      screen.getByText(/Tidak ada kapal terpilih|ada kapal, klik/),
    ).toBeTruthy()
  })
})

describe('PlacementScreen: rotating', () => {
  it('rotates with the R key, the button, and a right-click', async () => {
    const s = setup()
    const rotate = () => screen.getByRole('button', { name: /Rotasi/ })
    expect(rotate().textContent).toContain('mendatar')
    await userEvent.keyboard('r')
    expect(rotate().textContent).toContain('tegak')
    await userEvent.click(rotate())
    expect(rotate().textContent).toContain('mendatar')
    const prevented = !fireEvent.contextMenu(s.cell(4, 4))
    expect(prevented).toBe(true)
    expect(rotate().textContent).toContain('tegak')
  })

  it('places vertically after rotating', async () => {
    const s = setup()
    await userEvent.keyboard('R')
    await click(0, 0, s)
    expect(s.draft().ships[0]?.orientation).toBe('V')
  })

  it('ignores R with a modifier key and when the key is held down', () => {
    const s = setup()
    fireEvent.keyDown(window, { key: 'r', ctrlKey: true })
    fireEvent.keyDown(window, { key: 'r', repeat: true })
    fireEvent.keyDown(window, { key: 'x' })
    expect(s.draft().orientation).toBe('H')
  })

  it('stops listening when the screen goes away', () => {
    const s = setup()
    s.unmount()
    fireEvent.keyDown(window, { key: 'r' })
    expect(s.draft().orientation).toBe('H')
  })
})

describe('PlacementScreen: moving ships', () => {
  it('lifts a placed ship by clicking it on the board, then moves it', async () => {
    const s = setup()
    await click(0, 0, s)
    await click(0, 3, s) // part of the carrier
    expect(s.draft().ships).toEqual([])
    expect(s.draft().selected).toBe('carrier')
    expect(
      screen.getByText('Kapal Induk diangkat. Pilih tempat baru.'),
    ).toBeTruthy()
    await click(5, 0, s)
    expect(s.draft().ships[0]?.origin).toEqual({ row: 5, col: 0 })
  })

  it('lifts a placed ship by choosing it in the list', async () => {
    const s = setup()
    await click(0, 0, s)
    await userEvent.click(
      screen.getByRole('button', { name: /Kapal Induk \(5\)/ }),
    )
    expect(s.draft().ships).toEqual([])
    expect(screen.getByText(/Kapal Induk diangkat/)).toBeTruthy()
  })

  it('selecting a ship that is not placed just selects it', async () => {
    const s = setup()
    await userEvent.click(screen.getByRole('button', { name: /Perusak \(2\)/ }))
    expect(s.draft().selected).toBe('destroyer')
    expect(screen.queryByText(/diangkat/)).toBeNull()
  })
})

describe('PlacementScreen: Random, Reset, Start', () => {
  it('Random fills the board with a complete fleet', async () => {
    const s = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Acak' }))
    counter(5)
    expect(s.draft().selected).toBeNull()
    expect(screen.getByText('Armada diacak.')).toBeTruthy()
  })

  it('Reset empties the board', async () => {
    const s = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Acak' }))
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }))
    counter(0)
    expect(s.draft().selected).toBe('carrier')
    expect(screen.getByText('Papan dikosongkan.')).toBeTruthy()
  })

  describe('Start', () => {
    afterEach(() => vi.useRealTimers())

    it('before the fleet is complete: explains, blinks the missing ships, and does not start', async () => {
      vi.useFakeTimers()
      const s = setup()
      fireEvent.click(s.cell(0, 0)) // only the carrier
      fireEvent.click(screen.getByRole('button', { name: 'Mulai' }))
      expect(screen.getByText('Tempatkan semua kapal dulu.')).toBeTruthy()
      expect(s.game().phase).toBe('placement')
      expect(
        screen
          .getByRole('button', { name: /Kapal Induk \(5\)/ })
          .getAttribute('data-flash'),
      ).toBe('false')
      expect(
        screen
          .getByRole('button', { name: /Perusak \(2\)/ })
          .getAttribute('data-flash'),
      ).toBe('true')

      act(() => void vi.advanceTimersByTime(1200))
      expect(
        screen
          .getByRole('button', { name: /Perusak \(2\)/ })
          .getAttribute('data-flash'),
      ).toBe('false')
    })

    it('stops blinking as soon as the player acts', async () => {
      const s = setup()
      await userEvent.click(screen.getByRole('button', { name: 'Mulai' }))
      expect(
        screen
          .getByRole('button', { name: /Perusak \(2\)/ })
          .getAttribute('data-flash'),
      ).toBe('true')
      await click(0, 0, s)
      expect(
        screen
          .getByRole('button', { name: /Perusak \(2\)/ })
          .getAttribute('data-flash'),
      ).toBe('false')
    })

    it('with a complete fleet: starts the battle', async () => {
      const s = setup()
      await userEvent.click(screen.getByRole('button', { name: 'Acak' }))
      await userEvent.click(screen.getByRole('button', { name: 'Mulai' }))
      expect(s.game().phase).toBe('coinToss')
      expect(s.game().boards.player.ships).toHaveLength(5)
    })
  })

  it('goes back to the menu', async () => {
    const s = setup()
    await userEvent.click(
      screen.getByRole('button', { name: 'Kembali ke menu' }),
    )
    expect(s.game().phase).toBe('menu')
  })
})

describe('PlacementScreen: keyboard only', () => {
  async function tabToBoard() {
    for (let i = 0; i < 20; i++) {
      await userEvent.tab()
      if (document.activeElement?.hasAttribute('data-row')) return
    }
    throw new Error('never reached the board')
  }

  it('places the whole fleet and starts the battle without a mouse', async () => {
    const s = setup()
    await tabToBoard()
    expect(document.activeElement).toBe(s.cell(0, 0))

    for (let row = 0; row < 5; row++) {
      await userEvent.keyboard('{Enter}')
      if (row < 4) await userEvent.keyboard('{ArrowDown}')
    }
    counter(5)
    expect(s.draft().ships.map((ship) => ship.origin.row)).toEqual([
      0, 1, 2, 3, 4,
    ])

    // Board has one tab stop; the next ones are Rotate, Random, Reset, Start.
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.tab()
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Mulai' }),
    )
    await userEvent.keyboard('{Enter}')
    expect(s.game().phase).toBe('coinToss')
  })

  it('moves the preview with the arrow keys', async () => {
    const s = setup()
    await tabToBoard()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    expect(screen.getByText(/Kapal Induk di C1, mendatar/)).toBeTruthy()
    expect(document.activeElement).toBe(s.cell(0, 2))
  })
})

describe('PlacementScreen: language and accessibility', () => {
  it('speaks English when the language is English', async () => {
    const s = setup({ language: 'en' })
    expect(
      screen.getByRole('heading', { level: 1, name: 'Fleet placement' }),
    ).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Start' }))
    expect(screen.getByText('Place all your ships first.')).toBeTruthy()
    await userEvent.hover(s.cell(2, 2))
    expect(
      screen.getByText('Preview: Carrier at C3, horizontal: can be placed'),
    ).toBeTruthy()
  })

  it('re-translates the last message when the language changes', async () => {
    const env: TestEnv = createTestEnv()
    env.game.getState().newGame(1)
    renderWithEnv(<PlacementScreen />, env)
    await userEvent.click(screen.getByRole('button', { name: 'Mulai' }))
    expect(screen.getByText('Tempatkan semua kapal dulu.')).toBeTruthy()
    await act(() => env.i18n.changeLanguage('en'))
    expect(screen.getByText('Place all your ships first.')).toBeTruthy()
  })

  it('has no accessibility problems axe can find', async () => {
    const s = setup()
    await click(0, 0, s)
    await userEvent.hover(s.cell(4, 4))
    expect(await axeViolations(s.container)).toEqual([])
  })
})
