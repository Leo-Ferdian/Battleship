// @vitest-environment jsdom
import '../../test/setup'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  createShip,
  shipCells,
  type Coord,
  type ShotRecord,
} from '../../engine'
import { axeViolations } from '../../test/axe'
import { createTestEnv, renderWithEnv } from '../../test/render'
import { Board } from './Board'

const destroyer = createShip('destroyer', { row: 0, col: 0 }, 'H')
const cruiser = createShip('cruiser', { row: 2, col: 5 }, 'V')

let turn = 0
function shot(
  row: number,
  col: number,
  outcome: ShotRecord['outcome'],
  sunk?: ShotRecord['sunk'],
): ShotRecord {
  const base = { by: 'ai' as const, coord: { row, col }, outcome, turn: ++turn }
  return sunk ? { ...base, sunk } : base
}

function cellAt(
  container: HTMLElement,
  row: number,
  col: number,
): HTMLButtonElement {
  const found = container.querySelector<HTMLButtonElement>(
    `[data-row="${row}"][data-col="${col}"]`,
  )
  if (!found) throw new Error('no such cell')
  return found
}

describe('Board layout', () => {
  it('has 100 cells in a labelled group, plus A-J and 1-10 labels', () => {
    const { container } = renderWithEnv(
      <Board label="Radar musuh" ships={[]} shots={[]} />,
    )
    const group = screen.getByRole('group', { name: 'Radar musuh' })
    expect(group.querySelectorAll('button')).toHaveLength(100)
    expect(container.textContent).toContain('ABCDEFGHIJ')
    expect(container.textContent).toContain('10')
  })

  it('supports a smaller board', () => {
    renderWithEnv(<Board label="kecil" ships={[]} shots={[]} size={5} />)
    expect(screen.getByRole('group').querySelectorAll('button')).toHaveLength(
      25,
    )
  })

  it('draws whole ships under the cells and nothing for hidden ones', () => {
    const { container } = renderWithEnv(
      <Board label="Dek Anda" ships={[destroyer, cruiser]} shots={[]} />,
    )
    expect(
      container.querySelectorAll('[data-ship-state="intact"]'),
    ).toHaveLength(2)
    expect(container.querySelectorAll('[data-ship-state="sunk"]')).toHaveLength(
      0,
    )
  })

  it('rotates a vertical ship', () => {
    const { container } = renderWithEnv(
      <Board label="Dek Anda" ships={[cruiser]} shots={[]} />,
    )
    const transform = container
      .querySelector('[data-ship-state="intact"]')
      ?.parentElement?.getAttribute('transform')
    expect(transform).toContain('rotate(90)')
  })
})

describe('Board cells', () => {
  const sunkRecord = shot(0, 1, 'sunk', {
    type: 'destroyer',
    cells: shipCells(destroyer),
  })
  const shots = [shot(5, 5, 'miss'), shot(0, 0, 'hit'), sunkRecord]

  it('shows miss, hit and sunk states with spoken labels', () => {
    const { container } = renderWithEnv(
      <Board label="x" ships={[destroyer]} shots={shots} />,
    )
    expect(cellAt(container, 5, 5).getAttribute('data-state')).toBe('miss')
    expect(cellAt(container, 5, 5).getAttribute('aria-label')).toBe(
      'F6, meleset',
    )
    // The first hit lands on a ship that later sinks, so both of its cells read as sunk.
    expect(cellAt(container, 0, 0).getAttribute('data-state')).toBe('sunk')
    expect(cellAt(container, 0, 1).getAttribute('aria-label')).toBe(
      'B1, bagian dari Perusak yang tenggelam',
    )
  })

  it('shows a plain hit while the ship is still afloat', () => {
    const { container } = renderWithEnv(
      <Board label="x" ships={[cruiser]} shots={[shot(2, 5, 'hit')]} />,
    )
    expect(cellAt(container, 2, 5).getAttribute('data-state')).toBe('hit')
    expect(cellAt(container, 2, 5).getAttribute('aria-label')).toBe('F3, kena')
  })

  it('labels untouched cells and your own ships', () => {
    const { container } = renderWithEnv(
      <Board label="x" ships={[destroyer]} shots={[]} />,
    )
    expect(cellAt(container, 9, 9).getAttribute('aria-label')).toBe(
      'J10, belum ditembak',
    )
    expect(cellAt(container, 0, 0).getAttribute('aria-label')).toBe(
      'A1, Perusak Anda',
    )
  })

  it('speaks English when the language changes', () => {
    const { container } = renderWithEnv(
      <Board label="x" ships={[]} shots={shots} />,
      createTestEnv({ language: 'en' }),
    )
    expect(cellAt(container, 5, 5).getAttribute('aria-label')).toBe(
      'F6, missed',
    )
    expect(cellAt(container, 0, 1).getAttribute('aria-label')).toBe(
      'B1, part of a sunk Destroyer',
    )
  })

  it('draws a sunk ship dimmed on top, and a whole one underneath', () => {
    const { container } = renderWithEnv(
      <Board label="x" ships={[destroyer, cruiser]} shots={shots} />,
    )
    expect(container.querySelectorAll('[data-ship-state="sunk"]')).toHaveLength(
      1,
    )
    expect(
      container.querySelectorAll('[data-ship-state="intact"]'),
    ).toHaveLength(1)
  })

  it('shows the lock on the chosen cell, and says so', () => {
    const { container } = renderWithEnv(
      <Board
        label="x"
        ships={[]}
        shots={[]}
        lockedTarget={{ row: 4, col: 3 }}
      />,
    )
    expect(cellAt(container, 4, 3).getAttribute('data-locked')).toBe('true')
    expect(cellAt(container, 4, 3).getAttribute('aria-label')).toBe(
      'D5, terkunci sebagai target',
    )
    expect(container.querySelectorAll('[data-locked="true"]')).toHaveLength(1)
  })
})

describe('Board interaction', () => {
  it('reports the clicked cell', async () => {
    const onCellActivate = vi.fn<(coord: Coord) => void>()
    const { container } = renderWithEnv(
      <Board label="x" ships={[]} shots={[]} onCellActivate={onCellActivate} />,
    )
    await userEvent.click(cellAt(container, 6, 2))
    expect(onCellActivate).toHaveBeenCalledWith({ row: 6, col: 2 })
  })

  it('does nothing when read-only', async () => {
    const { container } = renderWithEnv(
      <Board label="x" ships={[]} shots={[]} />,
    )
    await userEvent.click(cellAt(container, 6, 2))
    expect(cellAt(container, 6, 2).className).not.toContain('interactive')
  })

  it('has exactly one cell reachable with Tab, which follows the arrow keys', async () => {
    const { container } = renderWithEnv(
      <Board
        label="x"
        ships={[]}
        shots={[]}
        onCellActivate={() => undefined}
      />,
    )
    const reachable = () =>
      [...container.querySelectorAll<HTMLButtonElement>('button')].filter(
        (b) => b.tabIndex === 0,
      )
    expect(reachable()).toHaveLength(1)
    expect(reachable()[0]).toBe(cellAt(container, 0, 0))

    cellAt(container, 0, 0).focus()
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{ArrowDown}')
    expect(document.activeElement).toBe(cellAt(container, 2, 1))
    expect(reachable()).toEqual([cellAt(container, 2, 1)])
  })

  it('stops at the edges instead of wrapping', async () => {
    const { container } = renderWithEnv(
      <Board
        label="x"
        ships={[]}
        shots={[]}
        onCellActivate={() => undefined}
      />,
    )
    cellAt(container, 0, 0).focus()
    await userEvent.keyboard('{ArrowUp}{ArrowLeft}')
    expect(document.activeElement).toBe(cellAt(container, 0, 0))
    cellAt(container, 9, 9).focus()
    await userEvent.keyboard('{ArrowDown}{ArrowRight}')
    expect(document.activeElement).toBe(cellAt(container, 9, 9))
  })

  it('fires with Enter on the focused cell and ignores other keys', async () => {
    const onCellActivate = vi.fn<(coord: Coord) => void>()
    const { container } = renderWithEnv(
      <Board label="x" ships={[]} shots={[]} onCellActivate={onCellActivate} />,
    )
    cellAt(container, 0, 0).focus()
    await userEvent.keyboard('{ArrowRight}a{Enter}')
    expect(onCellActivate).toHaveBeenCalledOnce()
    expect(onCellActivate).toHaveBeenCalledWith({ row: 0, col: 1 })
  })

  it('moves the tab stop when a cell is focused by click or script', () => {
    const { container } = renderWithEnv(
      <Board
        label="x"
        ships={[]}
        shots={[]}
        onCellActivate={() => undefined}
      />,
    )
    fireEvent.focus(cellAt(container, 3, 3))
    expect(cellAt(container, 3, 3).tabIndex).toBe(0)
    expect(cellAt(container, 0, 0).tabIndex).toBe(-1)
    fireEvent.focus(cellAt(container, 3, 3)) // same cell again: nothing changes
    expect(cellAt(container, 3, 3).tabIndex).toBe(0)
  })

  it('passes axe', async () => {
    const { container } = renderWithEnv(
      <Board
        label="Radar musuh"
        ships={[destroyer]}
        shots={[shot(5, 5, 'miss')]}
        lockedTarget={{ row: 1, col: 1 }}
        onCellActivate={() => undefined}
      />,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
