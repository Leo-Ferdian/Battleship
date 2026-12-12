import { useTranslation } from 'react-i18next'
import { ConsolePanel } from '../../components/ConsolePanel/ConsolePanel'
import { ShipSprite } from '../../components/ShipSprite/ShipSprite'
import { FLEET } from '../../engine'
import { shipsAfloat, type FleetLamp } from './fleetLamps'
import styles from './FleetStatus.module.css'

export interface FleetStatusProps {
  /** Which fleet this is: the enemy's (radar) or the player's own (deck). */
  side: 'radar' | 'deck'
  lamps: readonly FleetLamp[]
  /** On small screens the panel is a drawer. */
  drawer?: { defaultOpen: boolean } | undefined
}

/**
 * One row per ship with a lamp for each of its cells. The shape tells the state (hollow,
 * crossed, filled) and the words say it again, so colour is never the only signal.
 */
export function FleetStatus({ side, lamps, drawer }: FleetStatusProps) {
  const { t } = useTranslation()

  function statusText(lamp: FleetLamp): string {
    if (lamp.state === 'sunk') return t('battle.fleet.sunk')
    if (lamp.state === 'hit') {
      return t('battle.fleet.damage', {
        hits: lamp.hits,
        length: lamp.length,
      })
    }
    return side === 'radar'
      ? t('battle.fleet.afloat')
      : t('battle.fleet.intact')
  }

  return (
    <ConsolePanel
      title={t(`battle.fleet.${side}`)}
      drawer={drawer}
      className={styles['panel']}
    >
      <ul className={styles['list']}>
        {lamps.map((lamp) => (
          <li
            key={lamp.type}
            className={styles['item']}
            data-state={lamp.state}
          >
            <span className={styles['name']}>{t(`ships.${lamp.type}`)}</span>
            <span aria-hidden="true" className={styles['lamps']}>
              {Array.from({ length: lamp.length }, (_, index) => (
                <span
                  key={index}
                  className={styles['lamp']}
                  data-state={
                    lamp.state === 'sunk' || index < lamp.hits
                      ? 'hit'
                      : 'intact'
                  }
                />
              ))}
            </span>
            <span className={styles['status']}>
              <ShipSprite
                type={lamp.type}
                decorative
                state={lamp.state === 'sunk' ? 'sunk' : 'intact'}
                className={styles['sprite']}
              />
              {statusText(lamp)}
            </span>
          </li>
        ))}
      </ul>
      <p className={styles['summary']}>
        {t('battle.fleet.remaining', {
          count: shipsAfloat(lamps),
          total: FLEET.length,
        })}
      </p>
    </ConsolePanel>
  )
}
