// @vitest-environment jsdom
import '../test/setup'
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTestEnv } from '../test/render'
import { StoresProvider } from '../app/StoresProvider'
import { resolveReducedMotion, useReducedMotion } from './useReducedMotion'

describe('resolveReducedMotion', () => {
  it('lets the setting win and falls back to the system', () => {
    expect(resolveReducedMotion('on', false)).toBe(true)
    expect(resolveReducedMotion('off', true)).toBe(false)
    expect(resolveReducedMotion('system', true)).toBe(true)
    expect(resolveReducedMotion('system', false)).toBe(false)
  })
})

describe('useReducedMotion', () => {
  afterEach(() => vi.unstubAllGlobals())

  function setup(system: boolean) {
    let listener: () => void = () => undefined
    const query = {
      matches: system,
      addEventListener: (_: string, fn: () => void) => void (listener = fn),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('matchMedia', () => query)
    const env = createTestEnv()
    const hook = renderHook(() => useReducedMotion(), {
      wrapper: ({ children }) => (
        <StoresProvider stores={{ settings: env.settings, game: env.game }}>
          {children}
        </StoresProvider>
      ),
    })
    return { env, hook, query, fire: () => listener() }
  }

  it('follows the system when the setting is "system", including changes', () => {
    const { hook, query, fire } = setup(false)
    expect(hook.result.current).toBe(false)
    query.matches = true
    act(() => fire())
    expect(hook.result.current).toBe(true)
  })

  it('obeys the setting over the system', () => {
    const { env, hook } = setup(true)
    expect(hook.result.current).toBe(true)
    act(() => env.settings.getState().setReducedMotion('off'))
    expect(hook.result.current).toBe(false)
  })

  it('stops listening when removed', () => {
    const { hook, query } = setup(false)
    hook.unmount()
    expect(query.removeEventListener).toHaveBeenCalled()
  })

  it('still works when matchMedia does not exist', () => {
    const env = createTestEnv()
    const hook = renderHook(() => useReducedMotion(), {
      wrapper: ({ children }) => (
        <StoresProvider stores={{ settings: env.settings, game: env.game }}>
          {children}
        </StoresProvider>
      ),
    })
    expect(hook.result.current).toBe(false)
  })
})
