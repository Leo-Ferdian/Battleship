import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { SPEED_FACTOR } from '../../animation/speed'
import { EFFECT_MS, REDUCED_FLASH_MS } from '../../animation/timings'
import { useSettings } from '../../app/stores'
import { useReducedMotion } from '../../animation/useReducedMotion'
import type { ActiveEffect, BoardEffect } from '../../animation/visualDirector'
import { ShipGlyph } from '../../components/ShipSprite/ShipGlyph'
import { BOARD_SIZE, type Coord, type Side } from '../../engine'
import { boardHitBy } from './boardHitBy'
import styles from './EffectsLayer.module.css'
import {
  CELL,
  cellCenter,
  hitFrame,
  launchPoint,
  lockFrame,
  missFrame,
  missileFrame,
  sinkFrame,
  type Point,
} from './effects/motion'
import { useProgress } from './effects/useProgress'

/** The effect lengths at the chosen turn speed, matching what the director waits for. */
function useEffectMs(): Record<keyof typeof EFFECT_MS, number> {
  const factor = SPEED_FACTOR[useSettings((s) => s.turnSpeed)]
  return {
    ...EFFECT_MS,
    lock: EFFECT_MS.lock * factor,
    missile: EFFECT_MS.missile * factor,
    hit: EFFECT_MS.hit * factor,
    miss: EFFECT_MS.miss * factor,
    sink: EFFECT_MS.sink * factor,
    banner: EFFECT_MS.banner * factor,
  }
}

const SPAN = BOARD_SIZE * CELL
const SHIP_SCALE = CELL / 40

type Shot = Extract<BoardEffect, { coord: Coord }>
type Sink = Extract<BoardEffect, { kind: 'sink' }>

function Lock({ effect }: { effect: Shot }) {
  const p = useProgress(useEffectMs().lock)
  const { radius, arm, opacity } = lockFrame(p)
  const { x, y } = cellCenter(effect.coord)
  return (
    <g
      transform={`translate(${x} ${y})`}
      opacity={opacity}
      className={styles['accent']}
      data-effect="lock"
    >
      <circle r={radius} fill="none" strokeWidth={2} />
      <line x1={-arm} x2={arm} strokeWidth={2} />
      <line y1={-arm} y2={arm} strokeWidth={2} />
    </g>
  )
}

function Missile({ effect, from }: { effect: Shot; from: Point }) {
  const p = useProgress(useEffectMs().missile)
  const frame = missileFrame(p, from, cellCenter(effect.coord))
  const { x, y } = frame.position
  return (
    <g data-effect="missile">
      <line
        x1={from.x}
        y1={from.y}
        x2={x}
        y2={y}
        className={styles['trail']}
        strokeWidth={1.5 * (CELL / 34)}
      />
      <g transform={`translate(${x} ${y}) rotate(${frame.heading})`}>
        <g transform={`scale(${CELL / 34})`}>
          <path d="M0 -7L2.6 4L0 2L-2.6 4Z" className={styles['rocket']} />
          <circle cy={6} r={2.4} className={styles['ember']} />
        </g>
      </g>
    </g>
  )
}

function Hit({ effect }: { effect: Shot }) {
  const p = useProgress(useEffectMs().hit)
  const frame = hitFrame(p)
  const { x, y } = cellCenter(effect.coord)
  return (
    <g transform={`translate(${x} ${y})`} data-effect="hit">
      <circle
        r={frame.flash.radius}
        opacity={frame.flash.opacity}
        className={styles['flashFill']}
      />
      <circle
        r={frame.ring.radius}
        opacity={frame.ring.opacity}
        strokeWidth={frame.ring.width}
        fill="none"
        className={styles['dangerStroke']}
      />
      {frame.sparks.map((spark, i) => (
        <line
          key={i}
          x1={spark.from.x}
          y1={spark.from.y}
          x2={spark.to.x}
          y2={spark.to.y}
          strokeWidth={frame.width}
          strokeLinecap="round"
          opacity={1 - p}
          className={styles['emberStroke']}
        />
      ))}
    </g>
  )
}

function Miss({ effect }: { effect: Shot }) {
  const p = useProgress(useEffectMs().miss)
  const { x, y } = cellCenter(effect.coord)
  return (
    <g transform={`translate(${x} ${y})`} data-effect="miss">
      {missFrame(p).map((ring, i) => (
        <circle
          key={i}
          r={ring.radius}
          opacity={ring.opacity}
          strokeWidth={1.5 * (CELL / 34)}
          fill="none"
          className={styles['accentStroke']}
        />
      ))}
    </g>
  )
}

/** The ship itself, turning red and sinking, with a pulse ring and rising bubbles. */
function Sink({ effect }: { effect: Sink }) {
  const p = useProgress(useEffectMs().sink)
  const { type, cells } = effect.ship
  const rows = cells.map((cell) => cell.row)
  const cols = cells.map((cell) => cell.col)
  const row = Math.min(...rows)
  const col = Math.min(...cols)
  const vertical = new Set(cols).size === 1 && cells.length > 1
  const length = cells.length
  const frame = sinkFrame(p)
  const centre = vertical
    ? { x: (col + 0.5) * CELL, y: (row + length / 2) * CELL }
    : { x: (col + length / 2) * CELL, y: (row + 0.5) * CELL }
  const place = vertical
    ? `translate(${(col + 1) * CELL} ${row * CELL}) rotate(90)`
    : `translate(${col * CELL} ${row * CELL})`
  /** A point inside the ship, in board units. */
  const inside = (along: number, across: number): Point =>
    vertical
      ? { x: (col + 0.5 + across) * CELL, y: (row + along * length) * CELL }
      : { x: (col + along * length) * CELL, y: (row + 0.5 + across) * CELL }

  return (
    <g data-effect="sink">
      <g
        transform={`translate(${centre.x} ${centre.y}) rotate(${frame.tilt}) scale(${frame.scale}) translate(${-centre.x} ${-centre.y})`}
      >
        <g transform={`${place} scale(${SHIP_SCALE})`}>
          <g opacity={frame.intact}>
            <ShipGlyph type={type} cell={40} state="intact" />
          </g>
          <g opacity={frame.sunk}>
            <ShipGlyph type={type} cell={40} state="sunk" />
          </g>
        </g>
      </g>
      {frame.pulse !== null && (
        <circle
          cx={centre.x}
          cy={centre.y}
          r={frame.pulse.radius}
          opacity={frame.pulse.opacity}
          strokeWidth={2 * (CELL / 34)}
          fill="none"
          className={styles['dangerStroke']}
        />
      )}
      {frame.bubbles.map((bubble, i) => {
        const at = inside(bubble.along, bubble.across)
        return bubble.u > 0 ? (
          <circle
            key={i}
            cx={at.x}
            cy={at.y - bubble.rise}
            r={bubble.radius}
            opacity={bubble.opacity}
            fill="none"
            strokeWidth={CELL / 34}
            className={styles['bubble']}
          />
        ) : null
      })}
    </g>
  )
}

function cellStyle(coord: Coord, flash: CSSProperties): CSSProperties {
  const percent = 100 / BOARD_SIZE
  return {
    left: `${coord.col * percent}%`,
    top: `${coord.row * percent}%`,
    width: `${percent}%`,
    height: `${percent}%`,
    ...flash,
  }
}

export interface EffectsLayerProps {
  /** Which board this layer sits on. Effects for the other board are not drawn. */
  board: Side
  active: readonly ActiveEffect[]
  /** For the small deck: no banner, which would not fit. */
  compact?: boolean
}

/**
 * Draws the effects on top of one board, following the approved animation prototype. It is
 * decoration only: everything it shows is also in the log, so the whole layer is hidden from
 * screen readers. With reduced motion, hits, misses and sinkings become a short colour change
 * and the moving effects are left out.
 */
export function EffectsLayer({
  board,
  active,
  compact = false,
}: EffectsLayerProps) {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  const effectMs = useEffectMs()
  const bannerStyle = {
    '--dur-banner': `${effectMs.banner * (reduced ? 0.6 : 1)}ms`,
  } as CSSProperties
  const flashTime = { '--flash-ms': `${REDUCED_FLASH_MS}ms` } as CSSProperties
  const mine = active.filter(({ effect }) => boardHitBy(effect.by) === board)

  return (
    <div aria-hidden="true" className={styles['layer']}>
      <svg viewBox={`0 0 ${SPAN} ${SPAN}`} className={styles['svg']}>
        {board === 'ai' && !reduced && !compact && <Launcher />}
        {mine.map(({ id, effect }) => {
          if (reduced) return null
          const from = launchPoint(effect.by, BOARD_SIZE)
          switch (effect.kind) {
            case 'lock':
              return <Lock key={id} effect={effect} />
            case 'missile':
              return <Missile key={id} effect={effect} from={from} />
            case 'hit':
              return <Hit key={id} effect={effect} />
            case 'miss':
              return <Miss key={id} effect={effect} />
            case 'sink':
              return <Sink key={id} effect={effect} />
            default:
              return null
          }
        })}
      </svg>
      {mine.map(({ id, effect }) => {
        if (effect.kind === 'banner') {
          if (compact) return null
          return (
            <div
              key={id}
              className={styles['banner']}
              style={bannerStyle}
              data-effect="banner"
              data-side={effect.by}
            >
              <span className={styles['bannerText']}>
                {t(`banner.${effect.by}`, { ship: t(`ships.${effect.ship}`) })}
              </span>
            </div>
          )
        }
        if (!reduced) return null
        if (effect.kind === 'hit' || effect.kind === 'miss') {
          return (
            <div
              key={id}
              className={styles['flash']}
              style={cellStyle(effect.coord, flashTime)}
              data-effect={effect.kind}
              data-kind={effect.kind}
            />
          )
        }
        if (effect.kind === 'sink') {
          return (
            <div key={id} data-effect="sink">
              {effect.ship.cells.map((cell) => (
                <div
                  key={`${cell.row}-${cell.col}`}
                  className={styles['flash']}
                  style={cellStyle(cell, flashTime)}
                  data-kind="hit"
                />
              ))}
            </div>
          )
        }
        return null
      })}
    </div>
  )
}

/** The launcher below the radar board: a small triangle the missiles leave from. */
function Launcher() {
  const { x, y } = launchPoint('player', BOARD_SIZE)
  const k = CELL / 34
  return (
    <path
      d={`M${x - 9 * k} ${y + 7 * k}L${x} ${y - 6 * k}L${x + 9 * k} ${y + 7 * k}Z`}
      fill="none"
      strokeWidth={1.5 * k}
      className={styles['accentStroke']}
      opacity={0.6}
      data-part="launcher"
    />
  )
}
