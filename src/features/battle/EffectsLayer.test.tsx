// @vitest-environment jsdom
import '../../test/setup'
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ActiveEffect, BoardEffect } from '../../animation/visualDirector'
import { axeViolations } from '../../test/axe'
import { createTestEnv, renderWithEnv } from '../../test/render'
import { EffectsLayer } from './EffectsLayer'

const at = { row: 2, col: 3 }
const list = (...effects: BoardEffect[]): ActiveEffect[] =>
  effects.map((effect, index) => ({ id: index + 1, effect }))

function draw(
  board: 'ai' | 'player',
  active: ActiveEffect[],
  options: { reduced?: boolean } = {},
) {
  const env = createTestEnv()
  if (options.reduced) env.settings.getState().setReducedMotion('on')
  return renderWithEnv(<EffectsLayer board={board} active={active} />, env)
}

const kinds = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-effect]')].map((node) =>
    node.getAttribute('data-effect'),
  )

describe('EffectsLayer', () => {
  it('draws the shot of the player on the enemy board only', () => {
    const active = list({ kind: 'missile', coord: at, by: 'player' })
    expect(kinds(draw('ai', active).container)).toEqual(['missile'])
    expect(kinds(draw('player', active).container)).toEqual([])
  })

  it('draws the shot of the computer on the player board', () => {
    const active = list({ kind: 'hit', coord: at, by: 'ai' })
    expect(kinds(draw('player', active).container)).toEqual(['hit'])
    expect(kinds(draw('ai', active).container)).toEqual([])
  })

  it('places an effect on its cell', () => {
    const { container } = draw(
      'ai',
      list({ kind: 'lock', coord: at, by: 'player' }),
    )
    const node = container.querySelector('[data-effect="lock"]')
    // Cell (row 2, col 3): centre at 350, 250 on a board of 1000 units.
    expect(node?.getAttribute('transform')).toBe('translate(350 250)')
  })

  it('draws a hit as a flash, a ring and eight sparks, and a miss as three rings', () => {
    const hit = draw('ai', list({ kind: 'hit', coord: at, by: 'player' }))
    const hitNode = hit.container.querySelector('[data-effect="hit"]')
    expect(hitNode?.querySelectorAll('circle')).toHaveLength(2)
    expect(hitNode?.querySelectorAll('line')).toHaveLength(8)
    const miss = draw('ai', list({ kind: 'miss', coord: at, by: 'player' }))
    expect(
      miss.container.querySelectorAll('[data-effect="miss"] circle'),
    ).toHaveLength(3)
  })

  it('shows the launcher under the radar only', () => {
    expect(
      draw('ai', []).container.querySelector('[data-part="launcher"]'),
    ).not.toBeNull()
    expect(
      draw('player', []).container.querySelector('[data-part="launcher"]'),
    ).toBeNull()
  })

  it('leaves out the launcher and the banner on the small board', () => {
    const { container } = renderWithEnv(
      <EffectsLayer
        board="ai"
        compact
        active={list({ kind: 'banner', ship: 'carrier', by: 'player' })}
      />,
    )
    expect(container.querySelector('[data-part="launcher"]')).toBeNull()
    expect(container.querySelector('[data-effect="banner"]')).toBeNull()
  })

  it('draws the sinking ship itself, whole then sunk, with bubbles', () => {
    const cells = [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ]
    const { container } = draw(
      'ai',
      list({
        kind: 'sink',
        ship: { type: 'cruiser', cells },
        by: 'player',
      }),
    )
    const node = container.querySelector('[data-effect="sink"]')
    expect(node?.querySelector('[data-ship-state="intact"]')).not.toBeNull()
    expect(node?.querySelector('[data-ship-state="sunk"]')).not.toBeNull()
  })

  it('writes the banner in words, for either side', () => {
    draw('ai', list({ kind: 'banner', ship: 'carrier', by: 'player' }))
    expect(screen.getByText('Kapal Induk musuh tenggelam!')).toBeTruthy()
    draw('player', list({ kind: 'banner', ship: 'destroyer', by: 'ai' }))
    expect(screen.getByText('Perusak Anda tenggelam!')).toBeTruthy()
  })

  describe('with reduced motion', () => {
    it('leaves out the reticle and the missile', () => {
      const { container } = draw(
        'ai',
        list(
          { kind: 'lock', coord: at, by: 'player' },
          { kind: 'missile', coord: at, by: 'player' },
        ),
        { reduced: true },
      )
      expect(kinds(container)).toEqual([])
    })

    it('shows hits and misses as a short colour change, with no sparks or ripples', () => {
      const { container } = draw(
        'ai',
        list(
          { kind: 'hit', coord: at, by: 'player' },
          { kind: 'miss', coord: { row: 5, col: 5 }, by: 'player' },
        ),
        { reduced: true },
      )
      const flashes = container.querySelectorAll('[data-kind]')
      expect(flashes).toHaveLength(2)
      expect(container.querySelectorAll('svg *')).toHaveLength(0)
      expect(flashes[0]?.getAttribute('style')).toContain('--flash-ms: 120ms')
    })

    it('still shows the banner', () => {
      draw('ai', list({ kind: 'banner', ship: 'cruiser', by: 'player' }), {
        reduced: true,
      })
      expect(screen.getByText('Penjelajah musuh tenggelam!')).toBeTruthy()
    })
  })

  it('is hidden from screen readers and has no accessibility problems', async () => {
    const { container } = draw(
      'ai',
      list(
        { kind: 'missile', coord: at, by: 'player' },
        { kind: 'banner', ship: 'carrier', by: 'player' },
      ),
    )
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe(
      'true',
    )
    expect(container.querySelector('[data-effect="missile"]')).not.toBeNull()
    expect(await axeViolations(container)).toEqual([])
  })
})
