import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Board } from '../../components/Board/Board'
import { ConsolePanel } from '../../components/ConsolePanel/ConsolePanel'
import type { Board as BoardModel, PlacedShip, Side } from '../../engine'
import type { ActiveEffect } from '../../animation/visualDirector'
import { boardHitBy } from './boardHitBy'
import { EffectsLayer } from './EffectsLayer'
import styles from './MiniBoard.module.css'

export interface MiniBoardProps {
  /** Which board it shows: the radar (`ai`) or your own deck (`player`). */
  side: Side
  board: BoardModel
  /** The ships to draw: for the radar only the sunk ones. */
  ships: readonly PlacedShip[]
  active: readonly ActiveEffect[]
}

/**
 * A small copy of the board that is not on the big screen, so what happens there can be seen
 * at a glance: the computer's shots while you watch the radar, your own while you watch the
 * deck. It is a picture only: the log already says everything, so it is hidden from screen
 * readers and cannot take focus.
 */
export function MiniBoard({ side, board, ships, active }: MiniBoardProps) {
  const { t } = useTranslation()
  const title = t(side === 'ai' ? 'view.radar' : 'view.deck')
  const hiddenShips = active.flatMap(({ effect }) =>
    effect.kind === 'sink' && boardHitBy(effect.by) === side
      ? [effect.ship.type]
      : [],
  )
  return (
    <ConsolePanel title={title} className={styles['panel']}>
      <div
        className={styles['area']}
        aria-hidden="true"
        inert
        style={{ '--cell-min': '0px' } as CSSProperties}
      >
        <div className={styles['board']}>
          <Board
            label={title}
            ships={ships}
            shots={board.incoming}
            hiddenShips={hiddenShips}
            overlay={<EffectsLayer board={side} active={active} compact />}
          />
        </div>
      </div>
    </ConsolePanel>
  )
}
