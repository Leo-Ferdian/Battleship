import { useSyncExternalStore } from 'react'
import { useController } from '../../app/controller'
import type { ActiveEffect } from '../../animation/visualDirector'

/** The effects playing right now. The screen re-renders when this list changes. */
export function useActiveEffects(): readonly ActiveEffect[] {
  const { effects } = useController()
  return useSyncExternalStore(effects.subscribe, effects.getSnapshot)
}
