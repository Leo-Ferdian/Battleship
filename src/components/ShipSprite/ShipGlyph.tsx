import { SHIP_LENGTH, type ShipType } from '../../engine'
import { cx } from '../cx'
import styles from './ShipSprite.module.css'

/** How a ship looks: whole, sunk, or a placement preview that is valid or not. */
export type ShipState = 'intact' | 'sunk' | 'previewValid' | 'previewInvalid'

/** The outline of the hull: a rounded stern and a pointed bow, inset by `inset`. */
function hullPath(w: number, h: number, inset: number): string {
  const mid = h / 2
  const bow = h * 0.85
  const k = h * 0.12
  const i = inset
  return (
    `M${i + k} ${i}L${w - bow} ${i}Q${w - k} ${i + 1} ${w - i} ${mid}` +
    `Q${w - k} ${h - i - 1} ${w - bow} ${h - i}L${i + k} ${h - i}` +
    `Q${i} ${h - i} ${i} ${h - i - k}L${i} ${i + k}Q${i} ${i} ${i + k} ${i}Z`
  )
}

interface Unit {
  /** One tenth of a cell. All details are sized from this. */
  u: number
  cy: number
}

function Block({
  x,
  y,
  w,
  h,
  o,
}: {
  x: number
  y: number
  w: number
  h: number
  o: number
}) {
  return (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx={1.5}
      fillOpacity={o}
      strokeWidth={1}
      className={styles['part']}
    />
  )
}

function Turret({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fillOpacity={0.3}
        strokeWidth={1.4}
        className={styles['part']}
      />
      <path
        d={`M${cx + r * 0.5} ${cy - r * 0.4}h${r * 2.2}M${cx + r * 0.5} ${cy + r * 0.4}h${r * 2.2}`}
        strokeWidth={1.6}
        strokeLinecap="round"
        className={styles['line']}
      />
    </>
  )
}

function Funnel({ cx, cy, u }: { cx: number; cy: number; u: number }) {
  return (
    <circle
      cx={cx}
      cy={cy}
      r={u * 1.1}
      fillOpacity={0.35}
      strokeWidth={1.2}
      className={styles['part']}
    />
  )
}

function Details({ type, w, u, cy }: { type: ShipType; w: number } & Unit) {
  switch (type) {
    case 'carrier':
      return (
        <>
          <path
            d={`M${u * 3} ${cy}H${w - u * 11}`}
            strokeWidth={1}
            strokeDasharray="4 3"
            opacity={0.8}
            className={styles['line']}
          />
          <Block x={w * 0.3} y={u * 2.4} w={u * 2.4} h={u * 1.6} o={0.35} />
          <Block x={w * 0.45} y={u * 2.4} w={u * 2.4} h={u * 1.6} o={0.35} />
          <Block x={w * 0.6} y={u * 1.7} w={u * 4.4} h={u * 2} o={0.75} />
          {[0.08, 0.17, 0.26].map((f) => {
            const x = w * f
            const y = u * 7.4
            return (
              <path
                key={f}
                d={`M${x} ${y}h${u * 2.6}M${x + u * 0.9} ${y - u * 1.1}v${u * 2.2}M${x + u * 2.2} ${y - u * 0.5}v${u}`}
                strokeWidth={1.2}
                strokeLinecap="round"
                className={styles['line']}
              />
            )
          })}
        </>
      )
    case 'battleship':
      return (
        <>
          <Turret cx={w * 0.14} cy={cy} r={u * 1.6} />
          <Block
            x={w * 0.3}
            y={cy - u * 1.8}
            w={w * 0.18}
            h={u * 3.6}
            o={0.4}
          />
          <Block x={w * 0.34} y={cy - u} w={w * 0.07} h={u * 2} o={0.8} />
          <Funnel cx={w * 0.54} cy={cy} u={u} />
          <Turret cx={w * 0.62} cy={cy} r={u * 1.6} />
          <Turret cx={w * 0.76} cy={cy} r={u * 1.5} />
        </>
      )
    case 'cruiser':
      return (
        <>
          <Turret cx={w * 0.15} cy={cy} r={u * 1.4} />
          <Block
            x={w * 0.32}
            y={cy - u * 1.7}
            w={w * 0.2}
            h={u * 3.4}
            o={0.4}
          />
          <Block
            x={w * 0.36}
            y={cy - u * 0.9}
            w={w * 0.09}
            h={u * 1.8}
            o={0.8}
          />
          <Funnel cx={w * 0.58} cy={cy} u={u} />
          <Turret cx={w * 0.72} cy={cy} r={u * 1.4} />
        </>
      )
    case 'destroyer':
      return (
        <>
          <Block x={w * 0.1} y={cy - u * 2} w={u * 2.2} h={u} o={0.5} />
          <Block x={w * 0.1} y={cy + u} w={u * 2.2} h={u} o={0.5} />
          <Block x={w * 0.3} y={cy - u * 1.5} w={w * 0.2} h={u * 3} o={0.4} />
          <Block
            x={w * 0.35}
            y={cy - u * 0.8}
            w={w * 0.08}
            h={u * 1.6}
            o={0.8}
          />
          <Funnel cx={w * 0.58} cy={cy} u={u} />
          <Turret cx={w * 0.72} cy={cy} r={u * 1.2} />
        </>
      )
    case 'submarine':
      return (
        <>
          <path
            d={`M${u * 4} ${cy}H${w - u * 4}`}
            strokeWidth={1}
            strokeDasharray="3 3"
            opacity={0.7}
            className={styles['line']}
          />
          <Block x={w * 0.42} y={cy - u * 1.7} w={u * 4} h={u * 3.4} o={0.6} />
          <circle
            cx={w * 0.42 + u * 2}
            cy={cy}
            r={u * 0.6}
            strokeWidth={0}
            className={styles['part']}
          />
          <Block x={w * 0.68} y={u * 1.4} w={u * 2.4} h={u * 1.2} o={0.7} />
          <Block
            x={w * 0.68}
            y={u * 10 - u * 2.6}
            w={u * 2.4}
            h={u * 1.2}
            o={0.7}
          />
          <path
            d={`M${u * 1.6} ${cy - u * 1.2}v${u * 2.4}M${u * 0.6} ${cy}h${u * 1.6}`}
            strokeWidth={1.4}
            className={styles['line']}
          />
        </>
      )
  }
}

export interface ShipGlyphProps {
  type: ShipType
  /** Size of one cell in the drawing's own units. */
  cell?: number
  state?: ShipState
}

/**
 * The ship, drawn lying flat starting at (0, 0): as wide as its length in cells, one cell
 * tall. Place it with a transform, and rotate 90 degrees for a vertical ship.
 * Colours come from CSS variables set by the state class, never from this code.
 */
export function ShipGlyph({
  type,
  cell = 40,
  state = 'intact',
}: ShipGlyphProps) {
  const w = SHIP_LENGTH[type] * cell
  const h = cell
  const u = h / 10
  const cy = h / 2
  const hullOpacity = state === 'sunk' ? 0.92 : 0.2

  return (
    <g className={cx(styles['glyph'], styles[state])} data-ship-state={state}>
      {type === 'submarine' ? (
        <rect
          x={u * 0.8}
          y={u * 2.6}
          width={w - u * 1.6}
          height={h - u * 5.2}
          rx={(h - u * 5.2) / 2}
          fillOpacity={hullOpacity}
          strokeWidth={1.5}
          className={styles['hull']}
        />
      ) : (
        <>
          <path
            d={hullPath(w, h, u * 0.6)}
            fillOpacity={hullOpacity}
            strokeWidth={1.5}
            strokeLinejoin="round"
            className={styles['hull']}
          />
          <path
            d={hullPath(w, h, u * 1.8)}
            strokeWidth={0.8}
            opacity={0.55}
            className={styles['inner']}
          />
        </>
      )}
      <Details type={type} w={w} u={u} cy={cy} />
    </g>
  )
}
