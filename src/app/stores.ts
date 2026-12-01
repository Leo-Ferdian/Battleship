import { createContext, useContext } from 'react'
import { useStore } from 'zustand'
import type { GameStore, GameStoreApi } from '../store/gameStore'
import type { SettingsStore, SettingsStoreApi } from '../store/settingsStore'

export interface Stores {
  settings: SettingsStoreApi
  game: GameStoreApi
}

export const StoresContext = createContext<Stores | null>(null)

export function useStores(): Stores {
  const stores = useContext(StoresContext)
  if (stores === null)
    throw new Error('useStores must be used inside <StoresProvider>')
  return stores
}

/** Read part of the settings. Re-renders only when that part changes. */
export function useSettings<T>(selector: (state: SettingsStore) => T): T {
  return useStore(useStores().settings, selector)
}

/** Read part of the game store. Re-renders only when that part changes. */
export function useGame<T>(selector: (state: GameStore) => T): T {
  return useStore(useStores().game, selector)
}
