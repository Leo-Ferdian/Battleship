// @vitest-environment jsdom
import '../../test/setup'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FLEET, type ShipType } from '../../engine'
import { axeViolations } from '../../test/axe'
import { createTestEnv, renderWithEnv } from '../../test/render'
import { ShipGlyph } from './ShipGlyph'
import { ShipSprite } from './ShipSprite'

describe('ShipSprite', () => {
  it('draws all five ships, as wide as their length, named in the current language', () => {
    renderWithEnv(
      <>
        {FLEET.map((ship) => (
          <ShipSprite key={ship.type} type={ship.type} />
        ))}
      </>,
    )
    const expected: Record<ShipType, string> = {
      carrier: 'Kapal Induk (5 sel)',
      battleship: 'Kapal Perang (4 sel)',
      cruiser: 'Penjelajah (3 sel)',
      submarine: 'Kapal Selam (3 sel)',
      destroyer: 'Perusak (2 sel)',
    }
    for (const ship of FLEET) {
      const picture = screen.getByRole('img', { name: expected[ship.type] })
      expect(picture.getAttribute('viewBox')).toBe(`0 0 ${ship.length * 40} 40`)
      expect(picture.querySelector('[class*="hull"]')).not.toBeNull()
    }
  })

  it('is named in English too', () => {
    renderWithEnv(
      <ShipSprite type="cruiser" />,
      createTestEnv({ language: 'en' }),
    )
    expect(screen.getByRole('img', { name: 'Cruiser (3 cells)' })).toBeTruthy()
  })

  it('can be hidden from screen readers', () => {
    const { container } = renderWithEnv(
      <ShipSprite type="destroyer" decorative />,
    )
    expect(screen.queryByRole('img')).toBeNull()
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe(
      'true',
    )
  })

  it('passes axe', async () => {
    const { container } = renderWithEnv(<ShipSprite type="carrier" />)
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('ShipGlyph', () => {
  it('marks its state, for every state', () => {
    for (const state of [
      'intact',
      'sunk',
      'previewValid',
      'previewInvalid',
    ] as const) {
      const { container, unmount } = render(
        <svg>
          <ShipGlyph type="battleship" state={state} />
        </svg>,
      )
      expect(
        container.querySelector('g')?.getAttribute('data-ship-state'),
      ).toBe(state)
      unmount()
    }
  })

  it('fills a sunk hull more solidly than an intact one', () => {
    const opacity = (state: 'intact' | 'sunk') => {
      const { container, unmount } = render(
        <svg>
          <ShipGlyph type="cruiser" state={state} />
        </svg>,
      )
      const value = container
        .querySelector('[class*="hull"]')
        ?.getAttribute('fill-opacity')
      unmount()
      return Number(value)
    }
    expect(opacity('sunk')).toBeGreaterThan(opacity('intact'))
  })

  it('scales with the cell size', () => {
    const { container } = render(
      <svg>
        <ShipGlyph type="submarine" cell={20} />
      </svg>,
    )
    const hull = container.querySelector('[class*="hull"]')
    expect(Number(hull?.getAttribute('width'))).toBeLessThanOrEqual(60)
  })
})
