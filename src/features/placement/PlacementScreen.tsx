import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { matchesShortcut } from '../../app/shortcuts'
import { useGame, useStores } from '../../app/stores'
import { Board } from '../../components/Board/Board'
import { Button } from '../../components/Button/Button'
import { ConsolePanel } from '../../components/ConsolePanel/ConsolePanel'
import {
  FLEET,
  createBoard,
  createSeededRng,
  formatCoord,
  previewPlacement,
  shipAt,
  type Coord,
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

export interface PlacementScreenProps {
  /** Source of randomness for the Random button. Replaceable so tests are repeatable. */
  createRng?: () => Rng
}

export function PlacementScreen({
  createRng = () => createSeededRng(Date.now() >>> 0),
}: PlacementScreenProps) {
  const { t } = useTranslation()
  const { game } = useStores()
  const draft = useGame((state) => state.placement)
  const [hover, setHover] = useState<Coord | null>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [flash, setFlash] = useState(false)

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
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [game])

  useEffect(() => {
    if (!flash) return
    const timer = setTimeout(() => setFlash(false), FLASH_MS)
    return () => clearTimeout(timer)
  }, [flash])

  const ship = (type: ShipType) => t(`ships.${type}`)

  function onCellActivate(coord: Coord) {
    setFlash(false)
    const lifted = store().pickUpAt(coord)
    if (lifted !== null) {
      setMessage({ key: 'pickedUp', ship: lifted })
      return
    }
    const result = store().placeSelected(coord)
    if (result.ok) {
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
    setFlash(false)
    const wasPlaced = draft.ships.some((placed) => placed.type === type)
    store().selectShip(type)
    setMessage(wasPlaced ? { key: 'pickedUp', ship: type } : null)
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
    <main className={styles['screen']}>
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
          onContextMenu={(event) => {
            // Right-click rotates; the browser menu would only get in the way here.
            event.preventDefault()
            store().rotate()
          }}
        >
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
    </main>
  )
}
