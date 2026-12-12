import { useCallback, useEffect, useMemo, useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useController } from '../../app/controller'
import { matchesShortcut } from '../../app/shortcuts'
import {
  DESKTOP_QUERY,
  WIDE_SCREEN_QUERY,
  useMediaQuery,
} from '../../app/useMediaQuery'
import { useGame, useSettings, useStores } from '../../app/stores'
import type { LogEvent } from '../../store/gameStore'
import { Board } from '../../components/Board/Board'
import { Button } from '../../components/Button/Button'
import { cx } from '../../components/cx'
import { Modal } from '../../components/Modal/Modal'
import {
  TurnIndicator,
  type TurnStatus,
} from '../../components/TurnIndicator/TurnIndicator'
import { isShipSunk, shipCells, type Coord } from '../../engine'
import { CoinTossOverlay } from './CoinTossOverlay'
import { Announcer } from './Announcer'
import { CoachCard } from './CoachCard'
import { CommLog } from './CommLog'
import { boardHitBy } from './boardHitBy'
import { EffectsLayer } from './EffectsLayer'
import { FireControl, type LastShot } from './FireControl'
import { FleetStatus } from './FleetStatus'
import { MiniBoard } from './MiniBoard'
import { useActiveEffects } from './useActiveEffects'
import { Verdict } from './Verdict'
import { ViewSwitch } from './ViewSwitch'
import { deckFleetStatus, radarFleetStatus } from './fleetLamps'
import styles from './BattleScreen.module.css'

const BLINK_MS = 600

/** The most recent shot you fired, if any. */
function lastPlayerShot(log: readonly LogEvent[]): LastShot | null {
  for (let i = log.length - 1; i >= 0; i--) {
    const event = log[i]
    if (event?.type === 'shot' && event.by === 'player') {
      return {
        coord: event.coord,
        outcome: event.outcome,
        ship: event.shipType,
      }
    }
  }
  return null
}

/** The command centre: one big screen, fleet lamps on the left, log and fire control on the right. */
/** A tap this soon after a skip is ignored. */
const SKIP_GUARD_MS = 500

export function BattleScreen() {
  const { t } = useTranslation()
  const { game, settings } = useStores()
  const coachSeen = useSettings((s) => s.coachSeen)
  const { controller, director, sound } = useController()
  const state = useGame((s) => s.game)
  const turnPhase = useGame((s) => s.turnPhase)
  const view = useGame((s) => s.viewMode)
  const target = useGame((s) => s.lockedTarget)
  const log = useGame((s) => s.log)
  const stats = useGame((s) => s.stats.player)
  const deckAlert = useGame((s) => s.deckAlert)
  const active = useActiveEffects()
  const wide = useMediaQuery(WIDE_SCREEN_QUERY)
  const desktop = useMediaQuery(DESKTOP_QUERY)
  const [blink, setBlink] = useState(false)
  const [aim, setAim] = useState<Coord | null>(null)
  const [confirmExit, setConfirmExit] = useState(false)

  const store = () => game.getState()

  // Start the coin toss when the screen appears. Starting twice (StrictMode) is ignored.
  const phase = state.phase
  useEffect(() => {
    if (phase === 'coinToss') void controller.startPlay()
  }, [controller, phase])

  useEffect(() => {
    if (!blink) return
    const timer = setTimeout(() => setBlink(false), BLINK_MS)
    return () => clearTimeout(timer)
  }, [blink])

  /** Tembak: from the deck it returns to the radar; with no target it explains in the log. */
  const onFire = useCallback(() => {
    const s = game.getState()
    if (s.game.turn !== 'player' || s.turnPhase !== 'idle') return
    if (s.viewMode === 'deck') {
      s.setViewMode('radar')
      return
    }
    if (s.lockedTarget === null) {
      s.addNotice('selectTargetFirst')
      setBlink(true)
      return
    }
    void controller.fire()
  }, [game, controller])

  // Taps right after a skip are ignored, so a fast double-click can never skip the show
  // and then also lock and fire in the same breath.
  const skippedAt = useRef(0)
  function skip() {
    skippedAt.current = Date.now()
    director.fastForward()
  }

  function onCellActivate(coord: Coord) {
    if (Date.now() - skippedAt.current < SKIP_GUARD_MS) return
    const s = store()
    const same =
      s.lockedTarget !== null &&
      s.lockedTarget.row === coord.row &&
      s.lockedTarget.col === coord.col
    if (same) {
      onFire()
      return
    }
    sound.play('tick')
    s.lockTarget(coord)
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (document.querySelector('dialog[open]') !== null) return
      const s = game.getState()
      if (matchesShortcut(event, 'toggleView')) {
        // Shift+Tab stays the browser's "previous control", as in the spec.
        if (event.shiftKey || event.repeat) return
        if (event.key === 'Tab') event.preventDefault()
        s.setViewMode(s.viewMode === 'radar' ? 'deck' : 'radar')
      } else if (matchesShortcut(event, 'skip')) {
        const element = event.target
        if (
          element instanceof Element &&
          element.closest('input, select, textarea, a') !== null
        ) {
          return
        }
        if (s.turnPhase === 'idle' || s.game.phase === 'coinToss') return
        // Space would scroll the page, or press the focused button a second time.
        event.preventDefault()
        skippedAt.current = Date.now()
        director.fastForward()
      } else if (matchesShortcut(event, 'cancelTarget')) {
        s.clearTarget()
      } else if (matchesShortcut(event, 'fire')) {
        // On a button or field, Enter belongs to that control.
        const element = event.target
        if (
          element instanceof Element &&
          element.closest('button, a, input, select, textarea') !== null
        ) {
          return
        }
        if (event.repeat) return
        onFire()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [game, onFire, director])

  const { boards } = state
  const enemySunk = useMemo(
    () => boards.ai.ships.filter((ship) => isShipSunk(boards.ai, ship)),
    [boards.ai],
  )
  const lamps = useMemo(
    () =>
      view === 'radar'
        ? radarFleetStatus(boards.ai.incoming)
        : deckFleetStatus(boards.player.ships, boards.player.incoming),
    [view, boards],
  )

  const shownBoard = view === 'radar' ? 'ai' : 'player'
  // A ship that is sinking on the board on screen is drawn by the effect, not the board.
  const hiddenShips = active.flatMap(({ effect }) =>
    effect.kind === 'sink' && boardHitBy(effect.by) === shownBoard
      ? [effect.ship.type]
      : [],
  )
  // On your own deck, the ship that was just hit shakes. The radar never shows ships.
  const shaking =
    view === 'deck'
      ? (active.flatMap(({ effect }) => {
          if (effect.kind !== 'hit' || boardHitBy(effect.by) !== 'player')
            return []
          const ship = boards.player.ships.find((candidate) =>
            shipCells(candidate).some(
              (cell) =>
                cell.row === effect.coord.row && cell.col === effect.coord.col,
            ),
          )
          return ship ? [ship.type] : []
        })[0] ?? null)
      : null

  const status: TurnStatus =
    state.turn === 'player'
      ? turnPhase === 'idle'
        ? 'idle'
        : 'busy'
      : turnPhase === 'ending'
        ? 'busy'
        : turnPhase === 'aiThinking' || turnPhase === 'handoff'
          ? 'thinking'
          : 'firing'

  const lastShot = lastPlayerShot(log)
  const busy = turnPhase !== 'idle' && phase !== 'coinToss'

  const dimmed =
    view === 'deck' || state.turn !== 'player' || turnPhase !== 'idle'
  const accuracy =
    stats.shots === 0
      ? t('battle.stats.none')
      : t('battle.stats.percent', {
          value: Math.round((stats.hits / stats.shots) * 100),
        })

  return (
    <main className={styles['screen']}>
      <header className={styles['header']}>
        <h1 className={styles['title']}>{t('battle.title')}</h1>
        <TurnIndicator side={state.turn} status={status} />
        <div className={styles['headerEnd']}>
          <p className={styles['stats']}>
            <span>{t('battle.stats.shots', { count: stats.shots })}</span>
            <span aria-hidden="true" className={styles['statsDivider']} />
            <span>{t('battle.stats.accuracy', { value: accuracy })}</span>
          </p>
          <Button variant="ghost" onClick={() => setConfirmExit(true)}>
            {t('battle.menu')}
          </Button>
        </div>
      </header>

      <div className={styles['columns']}>
        <div className={styles['center']}>
          <div className={styles['console']}>
            <span aria-hidden="true" className={styles['bolt']} />
            <span aria-hidden="true" className={styles['bolt']} />
            <span aria-hidden="true" className={styles['bolt']} />
            <span aria-hidden="true" className={styles['bolt']} />
            {/* Keyed by view: switching remounts it, which replays the scan transition. */}
            <div key={view} className={styles['scan']}>
              <div className={styles['boardWrap']} data-blink={blink}>
                {view === 'radar' ? (
                  <Board
                    label={t('view.radar')}
                    ships={enemySunk}
                    shots={boards.ai.incoming}
                    lockedTarget={target}
                    crosshair
                    onCellHover={setAim}
                    onCellActivate={onCellActivate}
                    hiddenShips={hiddenShips}
                    overlay={<EffectsLayer board="ai" active={active} />}
                  />
                ) : (
                  <Board
                    label={t('view.deck')}
                    ships={boards.player.ships}
                    shots={boards.player.incoming}
                    hiddenShips={hiddenShips}
                    shaking={shaking}
                    overlay={<EffectsLayer board="player" active={active} />}
                  />
                )}
              </div>
            </div>
            {phase === 'gameOver' && turnPhase === 'ending' && (
              <Verdict won={state.winner === 'player'} />
            )}
            <ViewSwitch
              view={view}
              alert={deckAlert}
              onChange={(mode) => store().setViewMode(mode)}
            />
          </div>
        </div>

        <div className={styles['side']}>
          <div className={styles['sideInner']}>
            <FireControl
              target={target}
              dimmed={dimmed}
              onFire={onFire}
              last={lastShot}
              aim={aim}
              busy={busy}
              onSkip={skip}
            />
            {!coachSeen && (
              <CoachCard
                onDone={() => settings.getState().setCoachSeen(true)}
              />
            )}
            <CommLog
              events={log}
              drawer={wide ? undefined : { defaultOpen: true }}
            />
          </div>
        </div>

        <div key={view} className={cx(styles['fleet'], styles['fleetSwap'])}>
          <div className={styles['fleetInner']}>
            <FleetStatus
              side={view}
              lamps={lamps}
              drawer={wide ? undefined : { defaultOpen: false }}
            />
            {desktop &&
              (view === 'radar' ? (
                <MiniBoard
                  side="player"
                  board={boards.player}
                  ships={boards.player.ships}
                  active={active}
                />
              ) : (
                <MiniBoard
                  side="ai"
                  board={boards.ai}
                  ships={enemySunk}
                  active={active}
                />
              ))}
          </div>
        </div>
      </div>

      <Announcer events={log} />
      <CoinTossOverlay />
      <Modal
        open={confirmExit}
        onClose={() => setConfirmExit(false)}
        title={t('exit.title')}
      >
        <p>{t('exit.body')}</p>
        <div className={styles['dialogActions']}>
          <Button variant="primary" onClick={() => setConfirmExit(false)}>
            {t('exit.stay')}
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              controller.cancel()
              store().exitToMenu()
            }}
          >
            {t('exit.leave')}
          </Button>
        </div>
      </Modal>
    </main>
  )
}
