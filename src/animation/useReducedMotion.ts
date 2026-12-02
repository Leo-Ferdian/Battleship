import { useEffect, useState } from 'react'
import { useSettings } from '../app/stores'
import type { ReducedMotion } from '../store/settingsStore'

/** The setting wins; "system" defers to what the operating system asks for. */
export function resolveReducedMotion(
  setting: ReducedMotion,
  systemPrefers: boolean,
): boolean {
  if (setting === 'on') return true
  if (setting === 'off') return false
  return systemPrefers
}

const QUERY = '(prefers-reduced-motion: reduce)'

/** What the operating system asks for right now. */
export function systemPrefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches
  )
}

/** True when animations should be skipped or simplified. */
export function useReducedMotion(): boolean {
  const setting = useSettings((state) => state.reducedMotion)
  const [systemPrefers, setSystemPrefers] = useState(systemPrefersReducedMotion)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia(QUERY)
    const update = () => setSystemPrefers(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return resolveReducedMotion(setting, systemPrefers)
}
