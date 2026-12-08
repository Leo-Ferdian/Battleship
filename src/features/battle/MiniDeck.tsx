import { useTranslation } from 'react-i18next'
import { Board } from '../../components/Board/Board'
import { ConsolePanel } from '../../components/ConsolePanel/ConsolePanel'
import type { Board as BoardModel } from '../../engine'
import type { ActiveEffect } from '../../animation/visualDirector'
import { EffectsLayer } from './EffectsLayer'
import styles from './MiniDeck.module.css'

/**
 * A small copy of your own deck, shown beside the radar so the computer's shots can be seen
 * without leaving the radar. It is a picture only: the log already says everything, so it is
 * hidden from screen readers and cannot take focus.
 */
export function MiniDeck({
  board,
  active,
}: {
  board: BoardModel
  active: readonly ActiveEffect[]
}) {
  const { t } = useTranslation()
  const hiddenShips = active.flatMap(({ effect }) =>
    effect.kind === 'sink' && effect.by === 'ai' ? [effect.ship.type] : [],
  )
  return (
    <ConsolePanel title={t('miniDeck.title')} className={styles['panel']}>
      <div className={styles['board']} aria-hidden="true" inert>
        <Board
          label={t('miniDeck.title')}
          ships={board.ships}
          shots={board.incoming}
          hiddenShips={hiddenShips}
          overlay={<EffectsLayer board="player" active={active} compact />}
        />
      </div>
    </ConsolePanel>
  )
}
