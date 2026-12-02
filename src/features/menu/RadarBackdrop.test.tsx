// @vitest-environment jsdom
import '../../test/setup'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTestEnv, renderWithEnv } from '../../test/render'
import { RadarBackdrop } from './RadarBackdrop'
import { ISLANDS } from './radarMath'

afterEach(() => vi.unstubAllGlobals())

describe('RadarBackdrop', () => {
  it('draws the islands and the contacts, hidden from screen readers', () => {
    const { container } = renderWithEnv(<RadarBackdrop />)
    const svg = container.querySelector('svg')
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelectorAll('[data-island]')).toHaveLength(
      ISLANDS.length,
    )
    expect(container.querySelectorAll('[data-contact]')).toHaveLength(6)
  })

  it('lights islands and moves contacts as the sweep turns', () => {
    const callbacks: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      callbacks.push(cb)
      return callbacks.length
    })
    vi.stubGlobal('cancelAnimationFrame', () => undefined)
    const { container, unmount } = renderWithEnv(<RadarBackdrop />)
    expect(callbacks).toHaveLength(1)

    callbacks[0]?.(performance.now() + 2000)
    const sweep = container.querySelector('[data-sweep]')
    expect(sweep?.getAttribute('transform')).toMatch(/^rotate\(/)
    for (const island of container.querySelectorAll<SVGGElement>(
      '[data-island]',
    )) {
      const opacity = Number(island.style.opacity)
      expect(opacity).toBeGreaterThanOrEqual(0.4)
      expect(opacity).toBeLessThanOrEqual(1)
    }
    for (const contact of container.querySelectorAll('[data-contact]')) {
      expect(contact.getAttribute('transform')).toMatch(/^translate\(/)
    }
    expect(callbacks.length).toBeGreaterThan(1) // it keeps going

    unmount()
  })

  it('is a still picture with reduced motion, and never asks for frames', () => {
    const raf = vi.fn()
    vi.stubGlobal('requestAnimationFrame', raf)
    const env = createTestEnv()
    env.settings.getState().setReducedMotion('on')
    const { container } = renderWithEnv(<RadarBackdrop />, env)
    expect(raf).not.toHaveBeenCalled()
    expect(container.querySelector('svg')?.getAttribute('data-still')).toBe(
      'true',
    )
    expect(container.querySelectorAll('[data-contact]')).toHaveLength(3)
  })
})
