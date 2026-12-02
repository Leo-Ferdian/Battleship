import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../../animation/useReducedMotion'
import {
  ISLANDS,
  angleOf,
  degreesPast,
  glow,
  islandPath,
  polar,
  rerollContact,
  ringTicks,
  sweepAngle,
  trailSlices,
  type Contact,
} from './radarMath'
import styles from './RadarBackdrop.module.css'

const CONTACTS = 6
const SLICES = trailSlices()
const TICKS = ringTicks()
const ISLAND_SHAPES = ISLANDS.map((island) => ({
  island,
  d: islandPath(island),
  angle: angleOf(island.cx, island.cy),
}))

/** Where the contacts sit when motion is reduced and nothing moves. */
const STILL_CONTACTS: readonly Contact[] = [
  { angle: 70, radius: 60, active: true },
  { angle: 205, radius: 38, active: true },
  { angle: 300, radius: 74, active: true },
]
const STILL_SWEEP_ANGLE = 40

/**
 * The radar behind the menu: rings, a turning sweep with a fading trail, islands that light
 * up as the sweep passes them, and random contacts that show up and fade. Pure decoration.
 * With reduced motion it is a still picture.
 */
export function RadarBackdrop() {
  const reduced = useReducedMotion()
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = svgRef.current
    if (
      reduced ||
      svg === null ||
      typeof requestAnimationFrame !== 'function'
    ) {
      return
    }
    const sweepEl = svg.querySelector<SVGGElement>('[data-sweep]')
    const islandEls = [...svg.querySelectorAll<SVGGElement>('[data-island]')]
    const contactEls = [...svg.querySelectorAll<SVGGElement>('[data-contact]')]
    const contacts: (Contact & { ready: boolean; rolled: boolean })[] =
      contactEls.map(() => ({
        angle: 0,
        radius: 0,
        active: false,
        ready: false,
        rolled: false,
      }))

    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const sweep = sweepAngle(now - start)
      sweepEl?.setAttribute('transform', `rotate(${sweep.toFixed(2)})`)

      for (const el of islandEls) {
        const past = degreesPast(sweep, Number(el.dataset['angle']))
        el.style.opacity = String(glow(past, 0.4, 110))
      }

      contactEls.forEach((el, index) => {
        const contact = contacts[index]
        if (contact === undefined) return
        let past = degreesPast(sweep, contact.angle)
        // Once it has faded, move it somewhere new, just ahead of the sweep.
        if (!contact.ready || (past > 200 && !contact.rolled)) {
          Object.assign(contact, rerollContact(sweep, Math.random), {
            ready: true,
            rolled: true,
          })
          const { x, y } = polar(contact.angle, contact.radius)
          el.setAttribute(
            'transform',
            `translate(${x.toFixed(1)} ${y.toFixed(1)})`,
          )
          past = degreesPast(sweep, contact.angle)
        } else if (past < 100) {
          contact.rolled = false
        }
        el.style.opacity = contact.active ? String(glow(past, 0, 55)) : '0'
      })

      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reduced])

  return (
    <svg
      ref={svgRef}
      className={styles['radar']}
      viewBox="-100 -100 200 200"
      aria-hidden="true"
      data-still={reduced}
    >
      {[30, 60, 90].map((radius) => (
        <circle key={radius} r={radius} className={styles['ring']} />
      ))}
      <path d="M-90 0H90M0 -90V90" className={styles['ring']} />
      <path d={TICKS} className={styles['tick']} />

      {ISLAND_SHAPES.map(({ island, d, angle }) => (
        <g
          key={island.seed}
          data-island=""
          data-angle={angle.toFixed(1)}
          className={styles['island']}
          style={reduced ? { opacity: 0.55 } : { opacity: 0.4 }}
        >
          <path d={d} className={styles['land']} />
          <path
            d={d}
            className={styles['contour']}
            transform={`translate(${island.cx} ${island.cy}) scale(0.55) translate(${-island.cx} ${-island.cy})`}
          />
        </g>
      ))}

      {(reduced ? STILL_CONTACTS : Array.from({ length: CONTACTS })).map(
        (contact, index) => {
          const still = contact as Contact | undefined
          const at =
            still === undefined ? null : polar(still.angle, still.radius)
          return (
            <g
              key={index}
              data-contact=""
              className={styles['contact']}
              transform={at === null ? undefined : `translate(${at.x} ${at.y})`}
              style={{ opacity: at === null ? 0 : 0.7 }}
            >
              <path
                d="M0 -2.4L2.4 0L0 2.4L-2.4 0Z"
                className={styles['blip']}
              />
              <circle r="4.2" className={styles['blipRing']} />
            </g>
          )
        },
      )}

      <g
        data-sweep=""
        transform={reduced ? `rotate(${STILL_SWEEP_ANGLE})` : 'rotate(0)'}
      >
        {SLICES.map((slice, index) => (
          <path
            key={index}
            d={slice.d}
            className={styles['trail']}
            style={{ opacity: slice.opacity }}
          />
        ))}
        <line x1="0" y1="0" x2="0" y2="-90" className={styles['sweepLine']} />
      </g>
    </svg>
  )
}
