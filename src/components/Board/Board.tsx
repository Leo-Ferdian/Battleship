import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { useTranslation } from 'react-i18next'
import {
  BOARD_SIZE,
  COLUMN_LETTERS,
  allCoords,
  coordKey,
  formatCoord,
  isShipSunk,
  shipCells,
  type Coord,
  type PlacedShip,
  type ShipType,
  type ShotRecord,
} from '../../engine'
import { Cell, type CellState } from '../Cell/Cell'
import { cx } from '../cx'
import { ShipGlyph } from '../ShipSprite/ShipGlyph'
import { SUNK_OPACITY, sunkTransform } from '../ShipSprite/sunkLook'
import styles from './Board.module.css'

const CELL_UNITS = 40

export interface BoardProps {
  /** Already translated: names the board for screen readers ("Radar musuh"). */
  label: string
  /**
   * Ships to draw. On your own board that is the whole fleet. On the enemy radar pass only
   * the ships that are already sunk, so nothing hidden leaks out.
   */
  ships: readonly PlacedShip[]
  /** Every shot that landed on this board. */
  shots: readonly ShotRecord[]
  lockedTarget?: Coord | null
  /** Click, Enter, or Space on a cell. Leave out for a read-only board. */
  onCellActivate?: (coord: Coord) => void
  /**
   * Called with the cell under the pointer or the keyboard focus, and with null when both
   * have left the board. Used by placement to move the preview.
   */
  onCellHover?: (coord: Coord | null) => void
  /** Highlight the row and column under the pointer or focus, and their labels. */
  crosshair?: boolean
  /** A ship to draw as a placement preview: green if it can go there, red if not. */
  preview?: { ship: PlacedShip; valid: boolean } | null
  /** Decoration drawn over the whole board that never catches clicks (battle effects). */
  overlay?: ReactNode
  /** Ships to leave out of the drawing while an effect draws them (the sinking animation). */
  hiddenShips?: readonly ShipType[]
  /** A ship that shakes after being hit. */
  shaking?: ShipType | null
  size?: number
  className?: string
}

const ARROWS: Record<string, Coord | undefined> = {
  ArrowUp: { row: -1, col: 0 },
  ArrowDown: { row: 1, col: 0 },
  ArrowLeft: { row: 0, col: -1 },
  ArrowRight: { row: 0, col: 1 },
}

function shipLength(ship: PlacedShip): number {
  return shipCells(ship).length
}

function shipTransform(ship: PlacedShip): string {
  const x = ship.origin.col * CELL_UNITS
  const y = ship.origin.row * CELL_UNITS
  return ship.orientation === 'H'
    ? `translate(${x} ${y})`
    : `translate(${x + CELL_UNITS} ${y}) rotate(90)`
}

/**
 * The board, in three layers: drawing underneath (grid and whole ships), a grid of real
 * buttons in the middle, and sunk ships drawn over the top, dimmed, without catching clicks.
 */
export function Board({
  label,
  ships,
  shots,
  lockedTarget = null,
  onCellActivate,
  onCellHover,
  crosshair = false,
  preview = null,
  overlay = null,
  hiddenShips = [],
  shaking = null,
  size = BOARD_SIZE,
  className,
}: BoardProps) {
  const { t } = useTranslation()
  const gridRef = useRef<HTMLDivElement>(null)
  const [focused, setFocused] = useState<Coord>({ row: 0, col: 0 })
  const [aim, setAim] = useState<Coord | null>(null)

  const model = useMemo(() => {
    const shotAt = new Map(shots.map((shot) => [coordKey(shot.coord), shot]))
    const sunkShipAt = new Map<string, ShipType>()
    for (const shot of shots) {
      if (shot.sunk)
        for (const cell of shot.sunk.cells)
          sunkShipAt.set(coordKey(cell), shot.sunk.type)
    }
    const ownShipAt = new Map<string, ShipType>()
    for (const ship of ships)
      for (const cell of shipCells(ship))
        ownShipAt.set(coordKey(cell), ship.type)

    const board = { size, ships: [...ships], incoming: [...shots] }
    const sunkShips = ships.filter((ship) => isShipSunk(board, ship))
    const wholeShips = ships.filter((ship) => !sunkShips.includes(ship))
    return { shotAt, sunkShipAt, ownShipAt, sunkShips, wholeShips }
  }, [ships, shots, size])

  const onFocusCell = useCallback(
    (coord: Coord) => {
      setFocused((current) =>
        current.row === coord.row && current.col === coord.col
          ? current
          : coord,
      )
      if (crosshair) setAim(coord)
      onCellHover?.(coord)
    },
    [onCellHover, crosshair],
  )

  const onActivate = useCallback(
    (coord: Coord) => onCellActivate?.(coord),
    [onCellActivate],
  )

  function describe(coord: Coord, state: CellState, locked: boolean): string {
    const key = coordKey(coord)
    const where = formatCoord(coord)
    if (locked) return t('a11y.cell.locked', { coord: where })
    if (state === 'miss') return t('a11y.cell.miss', { coord: where })
    if (state === 'hit') return t('a11y.cell.hit', { coord: where })
    if (state === 'sunk') {
      const type = model.sunkShipAt.get(key)
      return t('a11y.cell.sunk', {
        coord: where,
        ship: type ? t(`ships.${type}`) : '',
      })
    }
    const own = model.ownShipAt.get(key)
    return own
      ? t('a11y.cell.ownShip', { coord: where, ship: t(`ships.${own}`) })
      : t('a11y.cell.empty', { coord: where })
  }

  function onPointerOver(event: MouseEvent<HTMLDivElement>) {
    if (!(event.target instanceof Element)) return
    const button = event.target.closest<HTMLElement>('button[data-row]')
    if (button === null) return
    const coord = {
      row: Number(button.dataset['row']),
      col: Number(button.dataset['col']),
    }
    if (crosshair) setAim(coord)
    onCellHover?.(coord)
  }

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    // Focus moving between cells is not leaving the board.
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setAim(null)
      onCellHover?.(null)
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = ARROWS[event.key]
    if (step === undefined) return
    event.preventDefault()
    const next = {
      row: Math.min(size - 1, Math.max(0, focused.row + step.row)),
      col: Math.min(size - 1, Math.max(0, focused.col + step.col)),
    }
    setFocused(next)
    gridRef.current
      ?.querySelector<HTMLButtonElement>(
        `[data-row="${next.row}"][data-col="${next.col}"]`,
      )
      ?.focus()
  }

  const span = size * CELL_UNITS
  const cssSize = { '--board-size': size } as CSSProperties

  return (
    <div className={cx(styles['frame'], className)} style={cssSize}>
      <span aria-hidden="true" />
      <div
        aria-hidden="true"
        className={cx(styles['labels'], styles['columns'])}
      >
        {Array.from({ length: size }, (_, col) => (
          <span key={col} data-aim={aim?.col === col ? 'true' : undefined}>
            {COLUMN_LETTERS.charAt(col)}
          </span>
        ))}
      </div>
      <div aria-hidden="true" className={cx(styles['labels'], styles['rows'])}>
        {Array.from({ length: size }, (_, row) => (
          <span key={row} data-aim={aim?.row === row ? 'true' : undefined}>
            {row + 1}
          </span>
        ))}
      </div>

      <div className={styles['stack']}>
        <svg
          className={styles['layer']}
          viewBox={`0 0 ${span} ${span}`}
          aria-hidden="true"
        >
          {Array.from({ length: size + 1 }, (_, i) => (
            <g key={i} stroke="var(--color-line)" strokeWidth={0.8}>
              <line x1={i * CELL_UNITS} y1={0} x2={i * CELL_UNITS} y2={span} />
              <line x1={0} y1={i * CELL_UNITS} x2={span} y2={i * CELL_UNITS} />
            </g>
          ))}
          {aim !== null && (
            <g fill="var(--color-accent)" opacity={0.09} data-crosshair="true">
              <rect
                x={0}
                y={aim.row * CELL_UNITS}
                width={span}
                height={CELL_UNITS}
              />
              <rect
                x={aim.col * CELL_UNITS}
                y={0}
                width={CELL_UNITS}
                height={span}
              />
            </g>
          )}
          {model.wholeShips
            .filter((ship) => !hiddenShips.includes(ship.type))
            .map((ship) => (
              <g key={ship.type} transform={shipTransform(ship)}>
                <g
                  className={
                    shaking === ship.type ? styles['shake'] : undefined
                  }
                  data-shaking={shaking === ship.type ? 'true' : undefined}
                >
                  <ShipGlyph
                    type={ship.type}
                    cell={CELL_UNITS}
                    state="intact"
                  />
                </g>
              </g>
            ))}
          {preview !== null && (
            <g
              transform={shipTransform(preview.ship)}
              opacity={0.9}
              pointerEvents="none"
              data-preview={preview.valid ? 'valid' : 'invalid'}
            >
              <ShipGlyph
                type={preview.ship.type}
                cell={CELL_UNITS}
                state={preview.valid ? 'previewValid' : 'previewInvalid'}
              />
            </g>
          )}
        </svg>

        <div
          ref={gridRef}
          role="group"
          aria-label={label}
          className={cx(styles['layer'], styles['grid'])}
          onKeyDown={onKeyDown}
          onMouseOver={onPointerOver}
          onMouseLeave={() => {
            setAim(null)
            onCellHover?.(null)
          }}
          onBlur={onBlur}
        >
          {allCoords(size).map((coord) => {
            const key = coordKey(coord)
            const shot = model.shotAt.get(key)
            const real: CellState =
              shot === undefined
                ? 'empty'
                : model.sunkShipAt.has(key)
                  ? 'sunk'
                  : shot.outcome === 'miss'
                    ? 'miss'
                    : 'hit'
            // While an effect sinks a ship, its cells show no marks yet: the marks appear
            // when the ship has gone down, as in the prototype. Screen readers still hear the truth.
            const sinkingType = model.sunkShipAt.get(key)
            const state: CellState =
              sinkingType !== undefined && hiddenShips.includes(sinkingType)
                ? 'empty'
                : real
            const locked =
              lockedTarget !== null &&
              lockedTarget.row === coord.row &&
              lockedTarget.col === coord.col
            return (
              <Cell
                key={key}
                coord={coord}
                state={state}
                locked={locked}
                label={describe(coord, real, locked)}
                tabbable={
                  coord.row === focused.row && coord.col === focused.col
                }
                interactive={onCellActivate !== undefined}
                onActivate={onActivate}
                onFocusCell={onFocusCell}
              />
            )
          })}
        </div>

        <svg
          className={cx(styles['layer'], styles['overlay'])}
          viewBox={`0 0 ${span} ${span}`}
          aria-hidden="true"
        >
          {model.sunkShips
            .filter((ship) => !hiddenShips.includes(ship.type))
            .map((ship) => (
              <g
                key={ship.type}
                transform={shipTransform(ship)}
                opacity={SUNK_OPACITY}
              >
                <g transform={sunkTransform(shipLength(ship), CELL_UNITS)}>
                  <ShipGlyph type={ship.type} cell={CELL_UNITS} state="sunk" />
                </g>
              </g>
            ))}
        </svg>

        {overlay !== null && <div className={styles['effects']}>{overlay}</div>}
      </div>
    </div>
  )
}
