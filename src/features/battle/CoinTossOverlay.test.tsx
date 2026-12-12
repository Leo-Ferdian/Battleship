// @vitest-environment jsdom
import '../../test/setup'
import { act, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MOTION_MS } from '../../animation/timings'
import { createTestEnv, renderWithEnv } from '../../test/render'
import { CoinTossOverlay } from './CoinTossOverlay'

function setup(options: { first: 'player' | 'ai'; reduced?: boolean }) {
  const env = createTestEnv()
  if (options.reduced) env.settings.getState().setReducedMotion('on')
  env.game.getState().newGame(3)
  env.game.setState((state) => ({
    game: { ...state.game, phase: 'coinToss', turn: options.first },
  }))
  return renderWithEnv(<CoinTossOverlay />, env)
}

describe('CoinTossOverlay', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('keeps the result back until the coin has landed, then shows it', () => {
    setup({ first: 'ai' })
    const status = screen.getByRole('status')
    expect(status.textContent).toBe('')
    act(() => void vi.advanceTimersByTime(MOTION_MS.coin - 1))
    expect(status.textContent).toBe('')
    act(() => void vi.advanceTimersByTime(1))
    expect(status.textContent).toBe('Komputer menembak lebih dulu.')
  })

  it('names the side the coin lands on, for either result', () => {
    const view = setup({ first: 'player' })
    const coin = view.container.ownerDocument.querySelector('[data-first]')
    expect(coin?.getAttribute('data-first')).toBe('player')
    expect(screen.getAllByText(/ANDA|KOMPUTER/)).toHaveLength(2)
  })

  it('with reduced motion the result is there at once and the coin does not spin', () => {
    setup({ first: 'player', reduced: true })
    expect(screen.getByRole('status').textContent).toBe(
      'Anda menembak lebih dulu.',
    )
    expect(
      document.querySelector('[data-first]')?.getAttribute('data-still'),
    ).toBe('true')
  })
})
