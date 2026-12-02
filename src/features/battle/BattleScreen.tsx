import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useController } from '../../app/controller'
import { matchesShortcut } from '../../app/shortcuts'
import { WIDE_SCREEN_QUERY, useMediaQuery } from '../../app/useMediaQuery'
import { useGame, useStores } from '../../app/stores'
import { Board } from '../../components/Board/Board'
import { Button } from '../../components/Button/Button'
import { cx } from '../../components/cx'
import { Modal } from '../../components/Modal/Modal'
import { TurnIndicator } from '../../components/TurnIndicator/TurnIndicator'
import { isShipSunk, type Coord } from '../../engine'
import { CoinTossOverlay } from './CoinTossOverlay'
import { Announcer } from './Announcer'
import { CommLog } from './CommLog'
import { boardHitBy } from './boardHitBy'
import { EffectsLayer } from './EffectsLayer'
import { FireControl } from './FireControl'
import { FleetStatus } from './FleetStatus'
import { useActiveEffects } from './useActiveEffects'
import { ViewSwitch } from './ViewSwitch'
import { deckFleetStatus, radarFleetStatus } from './fleetLamps'
import styles from './BattleScreen.module.css'

const BLINK_MS = 600

/** The command centre: one big screen, fleet lamps on the left, log and fire control on the right. */
export function BattleScreen() {
  const { t } = useTranslation()
  const { game } = useStores()
  const { controller } = useController()
  const state = useGame((s) => s.game)
  const turnPhase = useGame((s) => s.turnPhase)
  const view = useGame((s) => s.viewMode)
  const target = useGame((s) => s.lockedTarget)
  const log = useGame((s) => s.log)
  const stats = useGame((s) => s.stats.player)
  const deckAlert = useGame((s) => s.deckAlert)
  const active = useActiveEffects()
  const wide = useMediaQuery(WIDE_SCREEN_QUERY)
  const [blink, setBlink] = useState(false)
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

  function onCellActivate(coord: Coord) {
    const s = store()
    const same =
      s.lockedTarget !== null &&
      s.lockedTarget.row === coord.row &&
      s.lockedTarget.col === coord.col
    if (same) {
      onFire()
      return
    }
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
  }, [game, onFire])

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

  // The ships shake when a hit lands on the board that is on screen.
  const shownBoard = view === 'radar' ? 'ai' : 'player'
  const shaking = active.some(
    ({ effect }) =>
      effect.kind === 'hit' && boardHitBy(effect.by) === shownBoard,
  )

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
        <TurnIndicator side={state.turn} />
        <div className={styles['headerEnd']}>
          <p className={styles['stats']}>
            {t('battle.stats.shots', { count: stats.shots })}
            {'  '}
            {t('battle.stats.accuracy', { value: accuracy })}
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
              <div
                className={styles['boardWrap']}
                data-blink={blink}
                data-shake={shaking}
              >
                {view === 'radar' ? (
                  <Board
                    label={t('view.radar')}
                    ships={enemySunk}
                    shots={boards.ai.incoming}
                    lockedTarget={target}
                    onCellActivate={onCellActivate}
                    overlay={<EffectsLayer board="ai" active={active} />}
                  />
                ) : (
                  <Board
                    label={t('view.deck')}
                    ships={boards.player.ships}
                    shots={boards.player.incoming}
                    overlay={<EffectsLayer board="player" active={active} />}
                  />
                )}
              </div>
            </div>
            <ViewSwitch
              view={view}
              alert={deckAlert}
              onChange={(mode) => store().setViewMode(mode)}
            />
          </div>
        </div>

        <div className={styles['side']}>
          <CommLog
            events={log}
            drawer={wide ? undefined : { defaultOpen: true }}
          />
          <div className={styles['fireSlot']}>
            <FireControl target={target} dimmed={dimmed} onFire={onFire} />
          </div>
        </div>

        <div key={view} className={cx(styles['fleet'], styles['fleetSwap'])}>
          <FleetStatus
            side={view}
            lamps={lamps}
            drawer={wide ? undefined : { defaultOpen: false }}
          />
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
