import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useController } from '../../app/controller'
import { matchesShortcut } from '../../app/shortcuts'
import { useGame, useStores } from '../../app/stores'
import { Board } from '../../components/Board/Board'
import { Button } from '../../components/Button/Button'
import { ConsolePanel } from '../../components/ConsolePanel/ConsolePanel'
import { ShipSprite } from '../../components/ShipSprite/ShipSprite'
import {
  FLEET,
  SHIP_LENGTH,
  createBoard,
  createSeededRng,
  formatCoord,
  previewPlacement,
  shipAt,
  type Coord,
  type PlacedShip,
  type Rng,
  type ShipType,
} from '../../engine'
import { FleetList } from './FleetList'
import styles from './PlacementScreen.module.css'

/** What the last action says, kept as data so it is re-translated if the language changes. */
type Message =
  | {
      key:
        | 'incomplete'
        | 'allPlaced'
        | 'randomized'
        | 'reset'
        | 'outOfBounds'
        | 'overlap'
    }
  | { key: 'placed' | 'pickedUp'; ship: ShipType; coord?: Coord }

const FLASH_MS = 1200

/** The pointer must move this far before a press becomes a drag, so plain clicks still work. */
const DRAG_THRESHOLD_PX = 5

/** Width of one cell in the floating ship that follows the pointer. */
const GHOST_CELL_PX = 30

interface DragView {
  type: ShipType
  x: number
  y: number
}

interface Press {
  /** Set when the press began on the fleet list. */
  type: ShipType | null
  /** Set when the press began on a placed ship, so the ship can be lifted once it moves. */
  coord: Coord | null
  x: number
  y: number
  started: boolean
  /** Where a lifted ship came from, so a failed drop can put it back. */
  restore: PlacedShip | null
}

export interface PlacementScreenProps {
  /** Source of randomness for the Random button. Replaceable so tests are repeatable. */
  createRng?: () => Rng
}

export function PlacementScreen({
  createRng = () => createSeededRng(Date.now() >>> 0),
}: PlacementScreenProps) {
  const { t } = useTranslation()
  const { game } = useStores()
  const { sound } = useController()
  const draft = useGame((state) => state.placement)
  const [hover, setHover] = useState<Coord | null>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [flash, setFlash] = useState(false)
  const [drag, setDrag] = useState<DragView | null>(null)
  // True for an instant after a drop, so the click that follows it is not treated as a tap.
  const justDropped = useRef(false)

  const store = () => game.getState()

  // R rotates the selected ship, from anywhere on this screen.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        !matchesShortcut(event, 'rotate') ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return
      if (event.repeat) return
      game.getState().rotate()
      sound.play('tick')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [game, sound])

  useEffect(() => {
    if (!flash) return
    const timer = setTimeout(() => setFlash(false), FLASH_MS)
    return () => clearTimeout(timer)
  }, [flash])

  const ship = (type: ShipType) => t(`ships.${type}`)

  function onCellActivate(coord: Coord) {
    if (justDropped.current) return
    setFlash(false)
    const lifted = store().pickUpAt(coord)
    if (lifted !== null) {
      setMessage({ key: 'pickedUp', ship: lifted })
      return
    }
    const result = store().placeSelected(coord)
    if (result.ok) {
      sound.play('place')
      setMessage(
        result.complete
          ? { key: 'allPlaced' }
          : { key: 'placed', ship: result.type, coord },
      )
    } else if (result.reason === 'no-selection') {
      setMessage({ key: 'allPlaced' })
    } else {
      setMessage({
        key: result.reason === 'out-of-bounds' ? 'outOfBounds' : 'overlap',
      })
    }
  }

  function onSelect(type: ShipType) {
    if (justDropped.current) return
    sound.play('tick')
    setFlash(false)
    const wasPlaced = draft.ships.some((placed) => placed.type === type)
    store().selectShip(type)
    setMessage(wasPlaced ? { key: 'pickedUp', ship: type } : null)
  }

  /**
   * A press on a ship (in the list, or already on the board) that turns into a drag once the
   * pointer moves. The ship follows the pointer; the board shows where it would land, and
   * letting go drops it. A drop that does not fit puts a lifted ship back where it was.
   */
  function beginPress(
    event: PointerEvent,
    type: ShipType | null,
    coord: Coord | null,
  ) {
    if (event.button !== 0) return
    const press: Press = {
      type,
      coord,
      x: event.clientX,
      y: event.clientY,
      started: false,
      restore: null,
    }

    const move = (e: globalThis.PointerEvent) => {
      if (!press.started) {
        if (
          Math.hypot(e.clientX - press.x, e.clientY - press.y) <
          DRAG_THRESHOLD_PX
        )
          return
        if (press.coord !== null) {
          const board = { ...createBoard(), ships: store().placement.ships }
          press.restore = shipAt(board, press.coord) ?? null
          press.type = store().pickUpAt(press.coord)
        } else if (press.type !== null) {
          store().selectShip(press.type)
        }
        if (press.type === null) {
          finish()
          return
        }
        press.started = true
        setFlash(false)
        sound.play('tick')
      }
      if (press.type !== null)
        setDrag({ type: press.type, x: e.clientX, y: e.clientY })
    }

    const up = (e: globalThis.PointerEvent) => {
      finish()
      if (!press.started || press.type === null) return
      justDropped.current = true
      setTimeout(() => (justDropped.current = false), 0)
      const cell = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest<HTMLElement>('button[data-row]')
      const target =
        cell === null || cell === undefined
          ? null
          : {
              row: Number(cell.dataset['row']),
              col: Number(cell.dataset['col']),
            }
      if (target !== null) {
        const result = store().placeSelected(target)
        if (result.ok) {
          sound.play('place')
          setMessage(
            result.complete
              ? { key: 'allPlaced' }
              : { key: 'placed', ship: result.type, coord: target },
          )
          return
        }
        if (result.reason !== 'no-selection') {
          setMessage({
            key: result.reason === 'out-of-bounds' ? 'outOfBounds' : 'overlap',
          })
        }
      }
      // A ship that was lifted from the board goes back where it was.
      const from = press.restore
      if (from !== null) {
        if (store().placement.orientation !== from.orientation) store().rotate()
        store().placeSelected(from.origin)
      }
    }

    function finish() {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', finish)
      setDrag(null)
    }

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', finish)
  }

  function onBoardPress(event: PointerEvent) {
    if (!(event.target instanceof Element)) return
    const cell = event.target.closest<HTMLElement>('button[data-row]')
    if (cell === null) return
    const coord = {
      row: Number(cell.dataset['row']),
      col: Number(cell.dataset['col']),
    }
    const board = { ...createBoard(), ships: draft.ships }
    // Only a placed ship can be dragged from the board; empty water is a plain click.
    if (shipAt(board, coord) !== undefined) beginPress(event, null, coord)
  }

  function onStart() {
    const result = store().startBattleFromDraft()
    if (!result.ok) {
      setMessage({ key: 'incomplete' })
      setFlash(true)
    }
  }

  const occupied =
    hover !== null &&
    shipAt({ ...createBoard(), ships: draft.ships }, hover) !== undefined
  const preview =
    hover !== null && draft.selected !== null && !occupied
      ? previewPlacement(draft.ships, draft.selected, hover, draft.orientation)
      : null

  function previewText(): string {
    if (hover === null) return ''
    const where = formatCoord(hover)
    if (occupied) return t('placement.preview.occupied', { coord: where })
    if (preview === null) return t('placement.preview.nothingSelected')
    return t(
      `placement.preview.${preview.error === null ? 'ok' : preview.error === 'out-of-bounds' ? 'outOfBounds' : 'overlap'}`,
      {
        ship: ship(preview.ship.type),
        coord: where,
        orientation: t(`placement.orientation.${draft.orientation}`),
      },
    )
  }

  function messageText(): string {
    if (message === null) return ''
    if ('ship' in message) {
      return t(`placement.message.${message.key}`, {
        ship: ship(message.ship),
        coord: message.coord === undefined ? '' : formatCoord(message.coord),
      })
    }
    return t(`placement.message.${message.key}`)
  }

  return (
    <main className={styles['screen']} data-dragging={drag !== null}>
      <header className={styles['header']}>
        <h1 className={styles['title']}>{t('placement.title')}</h1>
        <Button variant="ghost" onClick={() => store().exitToMenu()}>
          {t('common.backToMenu')}
        </Button>
      </header>

      <div className={styles['columns']}>
        <ConsolePanel title={t('placement.fleet')}>
          <FleetList
            ships={draft.ships}
            selected={draft.selected}
            flashMissing={flash}
            onSelect={onSelect}
            onPress={(type, event) => beginPress(event, type, null)}
          />
          <p className={styles['counter']}>
            {t('placement.counter', {
              count: draft.ships.length,
              total: FLEET.length,
            })}
          </p>
        </ConsolePanel>

        <div
          className={styles['boardArea']}
          onPointerDown={onBoardPress}
          onContextMenu={(event) => {
            // Right-click rotates; the browser menu would only get in the way here.
            event.preventDefault()
            store().rotate()
            sound.play('tick')
          }}
        >
          <div className={styles['console']}>
            <span aria-hidden="true" className={styles['bolt']} />
            <span aria-hidden="true" className={styles['bolt']} />
            <span aria-hidden="true" className={styles['bolt']} />
            <span aria-hidden="true" className={styles['bolt']} />
            <Board
              label={t('placement.boardLabel')}
              ships={draft.ships}
              shots={[]}
              onCellActivate={onCellActivate}
              onCellHover={setHover}
              preview={
                preview === null
                  ? null
                  : { ship: preview.ship, valid: preview.error === null }
              }
            />
          </div>
          <p className={styles['previewLine']} role="status">
            {hover === null
              ? t('placement.preview.none')
              : t('placement.preview.line', { detail: previewText() })}
          </p>
        </div>

        <ConsolePanel title={t('placement.hintsTitle')}>
          <ul className={styles['hints']}>
            <li>{t('placement.hints.select')}</li>
            <li>{t('placement.hints.rotate')}</li>
            <li>{t('placement.hints.move')}</li>
            <li>{t('placement.hints.keyboard')}</li>
          </ul>
          <p className={styles['message']} role="status">
            {messageText()}
          </p>
        </ConsolePanel>
      </div>

      <div className={styles['actions']}>
        <div className={styles['secondary']}>
          <Button onClick={() => store().rotate()}>
            {t('placement.actions.rotateWith', {
              orientation: t(`placement.orientation.${draft.orientation}`),
            })}
          </Button>
          <Button
            onClick={() => {
              store().randomizePlacement(createRng())
              setFlash(false)
              setMessage({ key: 'randomized' })
            }}
          >
            {t('placement.actions.random')}
          </Button>
          <Button
            onClick={() => {
              store().resetPlacement()
              setFlash(false)
              setMessage({ key: 'reset' })
            }}
          >
            {t('placement.actions.reset')}
          </Button>
        </div>
        <Button variant="primary" onClick={onStart}>
          {t('placement.actions.start')}
        </Button>
      </div>

      {drag !== null && (
        <div
          aria-hidden="true"
          className={styles['ghost']}
          data-over-board={hover !== null}
          style={{ left: drag.x, top: drag.y }}
        >
          <div
            style={{
              width: SHIP_LENGTH[drag.type] * GHOST_CELL_PX,
              transform:
                draft.orientation === 'V' ? 'rotate(90deg)' : undefined,
            }}
          >
            <ShipSprite type={drag.type} decorative />
          </div>
        </div>
      )}
    </main>
  )
}
