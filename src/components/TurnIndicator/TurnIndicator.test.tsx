// @vitest-environment jsdom
import '../../test/setup'
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createTestEnv, renderWithEnv } from '../../test/render'
import { TurnIndicator } from './TurnIndicator'

describe('TurnIndicator', () => {
  it('says whose turn it is in words, in both languages', () => {
    const player = renderWithEnv(<TurnIndicator side="player" />)
    expect(screen.getByRole('status').textContent).toBe('Giliran Anda')
    player.unmount()

    renderWithEnv(
      <TurnIndicator side="ai" />,
      createTestEnv({ language: 'en' }),
    )
    expect(screen.getByRole('status').textContent).toBe("Computer's turn")
  })
})
