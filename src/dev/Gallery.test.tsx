// @vitest-environment jsdom
import '../test/setup'
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithEnv } from '../test/render'
import Gallery from './Gallery'

describe('Gallery', () => {
  it('renders every section without crashing', () => {
    const { container } = renderWithEnv(<Gallery />)
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy()
    expect(
      container.querySelectorAll('[data-ship-state]').length,
    ).toBeGreaterThanOrEqual(20)
    expect(screen.getAllByRole('group').length).toBeGreaterThanOrEqual(3)
    expect(
      container.querySelectorAll('[data-state="sunk"]').length,
    ).toBeGreaterThan(1)
  })
})
