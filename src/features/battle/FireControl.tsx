import { useTranslation } from 'react-i18next'
import { Button } from '../../components/Button/Button'
import { ConsolePanel } from '../../components/ConsolePanel/ConsolePanel'
import { formatCoord, type Coord, type ShipType } from '../../engine'
import styles from './FireControl.module.css'

export interface LastShot {
  coord: Coord
  outcome: 'miss' | 'hit' | 'sunk'
  ship?: ShipType | undefined
}

export interface FireControlProps {
  /** Your most recent shot, shown under the button so the result is never missed. */
  last?: LastShot | null | undefined
  target: Coord | null
  /** True when firing is not possible right now. The button stays active and explains. */
  dimmed: boolean
  onFire: () => void
  /** The cell under the pointer, shown while nothing is locked. */
  aim?: Coord | null | undefined
  /** An animation is playing: the hint explains how to skip it. */
  busy?: boolean | undefined
  /** Skips the animation that is playing. Shown only while one plays. */
  onSkip?: (() => void) | undefined
}

/** The target readout and the Fire button. The button is never switched off. */
export function FireControl({
  target,
  dimmed,
  onFire,
  last = null,
  aim = null,
  busy = false,
  onSkip,
}: FireControlProps) {
  const { t } = useTranslation()
  return (
    <ConsolePanel title={t('fire.title')}>
      <p className={styles['target']}>
        <span className={styles['label']}>{t('fire.target')}</span>
        <span
          className={styles['value']}
          data-aim={target === null && aim !== null ? 'true' : undefined}
        >
          {target !== null
            ? formatCoord(target)
            : aim !== null
              ? formatCoord(aim)
              : t('fire.none')}
        </span>
      </p>
      <Button
        variant="primary"
        className={styles['fire']}
        data-dimmed={dimmed}
        onClick={onFire}
      >
        {t('fire.button')}
      </Button>
      <p className={styles['last']}>
        <span className={styles['label']}>{t('fire.lastTitle')}</span>
        <span className={styles['lastValue']} data-outcome={last?.outcome}>
          {last === null
            ? t('fire.lastNone')
            : t(`fire.last.${last.outcome}`, {
                coord: formatCoord(last.coord),
                ship: last.ship === undefined ? '' : t(`ships.${last.ship}`),
              })}
        </span>
      </p>
      <p className={styles['hint']}>
        {busy ? t('fire.skipHint') : t('fire.hint')}
      </p>
      {busy && onSkip !== undefined && (
        <Button variant="ghost" onClick={onSkip}>
          {t('fire.skip')}
        </Button>
      )}
    </ConsolePanel>
  )
}
