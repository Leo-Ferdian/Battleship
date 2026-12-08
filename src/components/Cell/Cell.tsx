import { memo } from 'react'
import type { Coord } from '../../engine'
import { cx } from '../cx'
import styles from './Cell.module.css'

/** What is known about a cell. Every state has a shape, so colour is never the only clue. */
export type CellState = 'empty' | 'miss' | 'hit' | 'sunk'

export interface CellProps {
  coord: Coord
  state: CellState
  /** The player has marked this cell as the next target. */
  locked: boolean
  /** Already translated, e.g. "D5, belum ditembak". */
  label: string
  /** Roving tabindex: only one cell in the board is reachable with Tab. */
  tabbable: boolean
  /** When false the cell only shows information: no hover highlight. */
  interactive: boolean
  onActivate: (coord: Coord) => void
  onFocusCell: (coord: Coord) => void
}

function Marker({ state, locked }: { state: CellState; locked: boolean }) {
  if (locked) {
    return (
      <svg viewBox="0 0 40 40" aria-hidden="true" className={styles['marker']}>
        <circle
          cx="20"
          cy="20"
          r="11"
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="1.5"
        />
        <path
          d="M6 20H34M20 6V34"
          stroke="var(--color-accent)"
          strokeWidth="1"
        />
      </svg>
    )
  }
  switch (state) {
    case 'miss':
      return (
        <svg
          viewBox="0 0 40 40"
          aria-hidden="true"
          className={styles['marker']}
        >
          <circle cx="20" cy="20" r="4" fill="var(--color-accent)" />
        </svg>
      )
    case 'hit':
      return (
        <svg
          viewBox="0 0 40 40"
          aria-hidden="true"
          className={styles['marker']}
        >
          <circle cx="20" cy="20" r="14" fill="var(--color-danger-wash)" />
          <path
            d="M12 12L28 28M28 12L12 28"
            stroke="var(--color-danger)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'sunk':
      return (
        <svg
          viewBox="0 0 40 40"
          aria-hidden="true"
          className={styles['marker']}
        >
          <rect
            x="1"
            y="1"
            width="38"
            height="38"
            rx="2"
            fill="var(--color-danger)"
            fillOpacity={0.6}
          />
          <path
            d="M12 12L28 28M28 12L12 28"
            stroke="var(--color-on-danger)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'empty':
      return null
  }
}

/**
 * One square of the board: a real button, so it can be reached and used by keyboard
 * and read by a screen reader. The marker inside is just decoration for the eyes.
 */
function CellView({
  coord,
  state,
  locked,
  label,
  tabbable,
  interactive,
  onActivate,
  onFocusCell,
}: CellProps) {
  return (
    <button
      type="button"
      className={cx(styles['cell'], interactive && styles['interactive'])}
      data-state={state}
      data-locked={locked}
      data-row={coord.row}
      data-col={coord.col}
      aria-label={label}
      tabIndex={tabbable ? 0 : -1}
      onClick={() => onActivate(coord)}
      onFocus={() => onFocusCell(coord)}
    >
      <Marker state={state} locked={locked} />
    </button>
  )
}

/** Memoised so that firing at one cell does not redraw the other 99. */
export const Cell = memo(CellView)
