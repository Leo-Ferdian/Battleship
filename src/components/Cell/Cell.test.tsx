// @vitest-environment jsdom
import '../../test/setup'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { axeViolations } from '../../test/axe'
import { Cell, type CellProps, type CellState } from './Cell'

function setup(overrides: Partial<CellProps> = {}) {
  const props: CellProps = {
    coord: { row: 4, col: 3 },
    state: 'empty',
    locked: false,
    label: 'D5, belum ditembak',
    tabbable: true,
    interactive: true,
    onActivate: vi.fn(),
    onFocusCell: vi.fn(),
    ...overrides,
  }
  const result = render(<Cell {...props} />)
  return { props, ...result }
}

describe('Cell', () => {
  it('is a button named by its label', () => {
    setup()
    expect(
      screen.getByRole('button', { name: 'D5, belum ditembak' }),
    ).toBeTruthy()
  })

  it('draws no marker when empty, and one distinct marker for each other state', () => {
    const shapes: Record<CellState, string[]> = {
      empty: [],
      miss: ['circle'],
      hit: ['circle', 'path'],
      sunk: ['rect', 'path'],
    }
    for (const state of ['empty', 'miss', 'hit', 'sunk'] as const) {
      const { container, unmount } = setup({ state })
      const button = container.querySelector('button')
      expect(button?.getAttribute('data-state')).toBe(state)
      const drawn = [...(button?.querySelectorAll('svg > *') ?? [])].map(
        (node) => node.tagName,
      )
      expect(drawn).toEqual(shapes[state])
      unmount()
    }
  })

  it('shows a reticle (circle and crosshair) when locked', () => {
    const { container } = setup({
      locked: true,
      label: 'D5, terkunci sebagai target',
    })
    const button = container.querySelector('button')
    expect(button?.getAttribute('data-locked')).toBe('true')
    expect(
      [...(button?.querySelectorAll('svg > *') ?? [])].map((n) => n.tagName),
    ).toEqual(['circle', 'path'])
  })

  it('reports clicks and focus with its coordinate', async () => {
    const { props } = setup()
    await userEvent.click(screen.getByRole('button'))
    expect(props.onActivate).toHaveBeenCalledWith({ row: 4, col: 3 })
    expect(props.onFocusCell).toHaveBeenCalledWith({ row: 4, col: 3 })
  })

  it('can be activated from the keyboard', async () => {
    const { props } = setup()
    screen.getByRole('button').focus()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard(' ')
    expect(props.onActivate).toHaveBeenCalledTimes(2)
  })

  it('takes part in Tab only when it is the current cell', () => {
    const { container, rerender, props } = setup({ tabbable: true })
    expect(container.querySelector('button')?.tabIndex).toBe(0)
    rerender(<Cell {...props} tabbable={false} />)
    expect(container.querySelector('button')?.tabIndex).toBe(-1)
  })

  it('has no hover style when read-only', () => {
    const interactive = setup({ interactive: true })
    expect(interactive.container.querySelector('button')?.className).toContain(
      'interactive',
    )
    interactive.unmount()
    const readOnly = setup({ interactive: false })
    expect(readOnly.container.querySelector('button')?.className).not.toContain(
      'interactive',
    )
  })

  it('is never disabled', () => {
    setup({ interactive: false })
    expect(screen.getByRole('button')).toHaveProperty('disabled', false)
  })

  it('passes axe', async () => {
    const { container } = setup({ state: 'hit', label: 'D5, kena' })
    expect(await axeViolations(container)).toEqual([])
  })
})
