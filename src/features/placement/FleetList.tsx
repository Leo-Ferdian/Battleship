import type { PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ShipSprite } from '../../components/ShipSprite/ShipSprite'
import { cx } from '../../components/cx'
import { FLEET, type PlacedShip, type ShipType } from '../../engine'
import styles from './FleetList.module.css'

export interface FleetListProps {
  ships: readonly PlacedShip[]
  selected: ShipType | null
  /** Briefly true after Start is pressed too early: the ships still missing blink. */
  flashMissing: boolean
  onSelect: (type: ShipType) => void
  /** The pointer went down on a ship: it may turn into a drag. */
  onPress?: (type: ShipType, event: PointerEvent) => void
}

/** The five ships, each a button. Status is written in words, not only shown by colour. */
export function FleetList({
  ships,
  selected,
  flashMissing,
  onSelect,
  onPress,
}: FleetListProps) {
  const { t } = useTranslation()

  return (
    <ul className={styles['list']}>
      {FLEET.map(({ type, length }) => {
        const placed = ships.some((ship) => ship.type === type)
        const isSelected = selected === type
        const status = isSelected
          ? t('placement.status.selected')
          : placed
            ? t('placement.status.placed')
            : t('placement.status.notPlaced')
        return (
          <li key={type}>
            <button
              type="button"
              className={cx(styles['item'], isSelected && styles['selected'])}
              aria-pressed={isSelected}
              data-placed={placed}
              data-flash={flashMissing && !placed}
              onClick={() => onSelect(type)}
              onPointerDown={(event) => onPress?.(type, event)}
            >
              <span className={styles['name']}>
                {t('placement.shipLength', {
                  ship: t(`ships.${type}`),
                  length,
                })}
              </span>
              <ShipSprite type={type} decorative className={styles['sprite']} />
              <span className={styles['status']}>{status}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
