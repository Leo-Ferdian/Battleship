import { useSyncExternalStore } from 'react'

/**
 * Does the screen match this media query? Updates when it changes. Where `matchMedia` does
 * not exist (tests), `fallback` is used.
 */
export function useMediaQuery(query: string, fallback = true): boolean {
  const subscribe = (notify: () => void): (() => void) => {
    if (typeof window.matchMedia !== 'function') return () => undefined
    const list = window.matchMedia(query)
    list.addEventListener('change', notify)
    return () => list.removeEventListener('change', notify)
  }
  const getSnapshot = (): boolean =>
    typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : fallback
  return useSyncExternalStore(subscribe, getSnapshot, () => fallback)
}

/** Wide enough for the side panels to stay open (see the breakpoints in UX_FLOW). */
/** Full desktop layout: three columns, with a small copy of the other board on the left. */
export const DESKTOP_QUERY = '(min-width: 1100px)'

export const WIDE_SCREEN_QUERY = '(min-width: 800px)'
