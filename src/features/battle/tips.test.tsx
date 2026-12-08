// @vitest-environment jsdom
import '../../test/setup'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createSeededRng } from '../../engine'
import { axeViolations } from '../../test/axe'
import { renderWithEnv, createTestEnv } from '../../test/render'
import { CoachCard } from './CoachCard'
import { FireControl } from './FireControl'
import { describeLogEvent } from './logText'
import { MiniBoard } from './MiniBoard'
import { DeckAlert } from './DeckAlert'

describe('CoachCard', () => {
  it('goes through the tips one at a time and finishes on the last', async () => {
    const onDone = vi.fn()
    renderWithEnv(<CoachCard onDone={onDone} />)
    expect(screen.getByText(/1 dari 4/)).toBeTruthy()
    for (let i = 0; i < 3; i++) {
      await userEvent.click(screen.getByRole('button', { name: 'Berikutnya' }))
    }
    expect(screen.getByText(/4 dari 4/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Lewati' })).toBeNull()
    expect(onDone).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Mengerti' }))
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('can be skipped at any step, and has no accessibility problems', async () => {
    const onDone = vi.fn()
    const { container } = renderWithEnv(<CoachCard onDone={onDone} />)
    expect(await axeViolations(container)).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Lewati' }))
    expect(onDone).toHaveBeenCalledTimes(1)
  })
})

describe('FireControl last shot', () => {
  it('shows "none yet", then the result of the last shot in words', () => {
    const first = renderWithEnv(
      <FireControl target={null} dimmed={false} onFire={() => {}} />,
    )
    expect(screen.getByText('Belum ada')).toBeTruthy()
    first.unmount()
    renderWithEnv(
      <FireControl
        target={null}
        dimmed={false}
        onFire={() => {}}
        last={{ coord: { row: 3, col: 3 }, outcome: 'sunk', ship: 'cruiser' }}
      />,
    )
    expect(screen.getByText('D4 · Penjelajah tenggelam')).toBeTruthy()
  })
})

describe('log lines', () => {
  it('say who fired, and carry a shape that matches the board marker', () => {
    const env = createTestEnv()
    const t = env.i18n.t.bind(env.i18n)
    const line = describeLogEvent(
      {
        type: 'shot',
        by: 'ai',
        coord: { row: 0, col: 0 },
        outcome: 'hit',
      },
      t,
    )
    expect(line.text).toBe('Komputer menembak A1: kapal Anda kena!')
    expect(line.mark).toBe('hit')
    expect(line.tone).toBe('danger')
  })
})

describe('MiniBoard', () => {
  it('is a picture only: hidden from screen readers and out of the tab order', () => {
    const env = createTestEnv()
    const store = env.game.getState()
    store.newGame(5)
    store.randomizePlacement(createSeededRng(2))
    store.startBattleFromDraft()
    const board = env.game.getState().game.boards.player
    const { container } = renderWithEnv(
      <MiniBoard side="player" board={board} ships={board.ships} active={[]} />,
      env,
    )
    const picture = container.querySelector('[inert]')
    expect(picture?.getAttribute('aria-hidden')).toBe('true')
    expect(picture?.querySelectorAll('[data-row]')).toHaveLength(100)
    // Small cells must not be forced up to the touch size, or the grid spills out.
    expect((picture as HTMLElement).style.getPropertyValue('--cell-min')).toBe(
      '0px',
    )
  })
})

describe('DeckAlert', () => {
  it('shows nothing until the computer shoots, then offers to show the deck or to dismiss', async () => {
    const onShowDeck = vi.fn()
    const onDismiss = vi.fn()
    const quiet = renderWithEnv(
      <DeckAlert
        active={false}
        onShowDeck={onShowDeck}
        onDismiss={onDismiss}
      />,
    )
    expect(screen.getByRole('status').textContent).toBe('')
    quiet.unmount()
    const { container } = renderWithEnv(
      <DeckAlert active onShowDeck={onShowDeck} onDismiss={onDismiss} />,
    )
    expect(screen.getByRole('status').textContent).toContain(
      'Komputer menembak saat Anda di radar.',
    )
    expect(await axeViolations(container)).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Lihat Dek' }))
    await userEvent.click(
      screen.getByRole('button', { name: 'Tutup peringatan' }),
    )
    expect(onShowDeck).toHaveBeenCalledTimes(1)
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})
