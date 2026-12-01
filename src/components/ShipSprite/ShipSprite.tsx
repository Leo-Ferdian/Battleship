import { useTranslation } from 'react-i18next'
import { SHIP_LENGTH, type ShipType } from '../../engine'
import { ShipGlyph, type ShipState } from './ShipGlyph'

export interface ShipSpriteProps {
  type: ShipType
  state?: ShipState
  className?: string | undefined
  /** Size of one cell in drawing units. Only affects detail proportions, not screen size. */
  cell?: number
  /** Hide it from screen readers, for when the ship's name is written right next to it. */
  decorative?: boolean
}

/** A ship as a standalone picture, named for screen readers. */
export function ShipSprite({
  type,
  state = 'intact',
  className,
  cell = 40,
  decorative = false,
}: ShipSpriteProps) {
  const { t } = useTranslation()
  const length = SHIP_LENGTH[type]
  return (
    <svg
      viewBox={`0 0 ${length * cell} ${cell}`}
      {...(decorative
        ? { 'aria-hidden': true }
        : {
            role: 'img',
            'aria-label': t('a11y.ship', { ship: t(`ships.${type}`), length }),
          })}
      className={className}
    >
      <ShipGlyph type={type} state={state} cell={cell} />
    </svg>
  )
}
