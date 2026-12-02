import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { REDUCED_FLASH_MS } from '../../animation/timings'
import { useReducedMotion } from '../../animation/useReducedMotion'
import type { ActiveEffect } from '../../animation/visualDirector'
import { BOARD_SIZE, type Coord, type Side } from '../../engine'
import { boardHitBy } from './boardHitBy'
import styles from './EffectsLayer.module.css'

const CELL_PERCENT = 100 / BOARD_SIZE
const SPARK_ANGLES = [0, 60, 120, 180, 240, 300]
const RIPPLES = [0, 1, 2]

function cellStyle(coord: Coord): CSSProperties {
  return {
    left: `${coord.col * CELL_PERCENT}%`,
    top: `${coord.row * CELL_PERCENT}%`,
    width: `${CELL_PERCENT}%`,
    height: `${CELL_PERCENT}%`,
  }
}

export interface EffectsLayerProps {
  /** Which board this layer sits on. Effects for the other board are not drawn. */
  board: Side
  active: readonly ActiveEffect[]
}

/**
 * Draws the effects on top of one board. It is decoration only: everything it shows is also
 * in the log, so the whole layer is hidden from screen readers. With reduced motion, hits,
 * misses and sinkings become a short colour change and the moving effects are left out.
 */
export function EffectsLayer({ board, active }: EffectsLayerProps) {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  const flashTime = { '--flash-ms': `${REDUCED_FLASH_MS}ms` } as CSSProperties

  return (
    <div aria-hidden="true" className={styles['layer']}>
      {active
        .filter(({ effect }) => boardHitBy(effect.by) === board)
        .map(({ id, effect }) => {
          switch (effect.kind) {
            case 'lock':
              return reduced ? null : (
                <div
                  key={id}
                  className={styles['reticle']}
                  style={cellStyle(effect.coord)}
                  data-effect="lock"
                >
                  <span className={styles['cross']} />
                </div>
              )
            case 'missile':
              return reduced ? null : (
                <div
                  key={id}
                  className={styles['missile']}
                  style={cellStyle(effect.coord)}
                  data-effect="missile"
                >
                  <span className={styles['trail']} />
                  <span className={styles['head']} />
                </div>
              )
            case 'hit':
              return reduced ? (
                <div
                  key={id}
                  className={styles['flash']}
                  style={{ ...cellStyle(effect.coord), ...flashTime }}
                  data-effect="hit"
                  data-kind="hit"
                />
              ) : (
                <div
                  key={id}
                  className={styles['impact']}
                  style={cellStyle(effect.coord)}
                  data-effect="hit"
                >
                  <span className={styles['burst']} />
                  <span className={styles['ring']} />
                  {SPARK_ANGLES.map((angle) => (
                    <span
                      key={angle}
                      className={styles['spark']}
                      style={{ '--a': `${angle}deg` } as CSSProperties}
                    />
                  ))}
                </div>
              )
            case 'miss':
              return reduced ? (
                <div
                  key={id}
                  className={styles['flash']}
                  style={{ ...cellStyle(effect.coord), ...flashTime }}
                  data-effect="miss"
                  data-kind="miss"
                />
              ) : (
                <div
                  key={id}
                  className={styles['impact']}
                  style={cellStyle(effect.coord)}
                  data-effect="miss"
                >
                  {RIPPLES.map((index) => (
                    <span
                      key={index}
                      className={styles['ripple']}
                      style={{ '--i': index } as CSSProperties}
                    />
                  ))}
                </div>
              )
            case 'sink':
              return (
                <div key={id} data-effect="sink">
                  {effect.ship.cells.map((cell) => (
                    <div
                      key={`${cell.row}-${cell.col}`}
                      className={reduced ? styles['flash'] : styles['pulse']}
                      style={{ ...cellStyle(cell), ...flashTime }}
                      data-kind="hit"
                    />
                  ))}
                </div>
              )
            case 'banner':
              return (
                <div
                  key={id}
                  className={styles['banner']}
                  data-effect="banner"
                  data-side={effect.by}
                >
                  <span className={styles['bannerText']}>
                    {t(`banner.${effect.by}`, {
                      ship: t(`ships.${effect.ship}`),
                    })}
                  </span>
                </div>
              )
          }
        })}
    </div>
  )
}
