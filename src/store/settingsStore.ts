import {
  createJSONStorage,
  persist,
  type StateStorage,
} from 'zustand/middleware'
import { createStore, type StoreApi } from 'zustand/vanilla'
import type { Language } from '../i18n'

export type { Language }

export type ReducedMotion = 'system' | 'on' | 'off'

export interface Settings {
  language: Language
  autoSwitchToDeck: boolean
  reducedMotion: ReducedMotion
  sound: boolean
  haptics: boolean
}

export interface SettingsActions {
  setLanguage(language: Language): void
  setAutoSwitchToDeck(value: boolean): void
  setReducedMotion(value: ReducedMotion): void
  setSound(value: boolean): void
  setHaptics(value: boolean): void
}

export type SettingsStore = Settings & SettingsActions
export type SettingsStoreApi = StoreApi<SettingsStore>

/** The version is part of the key, so a future format change can use a new key. */
export const SETTINGS_STORAGE_KEY = 'battleship:settings:v1'

export const DEFAULT_SETTINGS: Settings = {
  language: 'id',
  autoSwitchToDeck: true,
  reducedMotion: 'system',
  sound: true,
  haptics: true,
}

/** localStorage can throw (private mode, blocked site data). This never does. */
function safeStorage(getStorage: () => StateStorage): StateStorage {
  return {
    getItem(key) {
      try {
        return getStorage().getItem(key)
      } catch {
        return null
      }
    },
    setItem(key, value) {
      try {
        getStorage().setItem(key, value)
      } catch {
        // The setting still works for this visit; it just will not be remembered.
      }
    },
    removeItem(key) {
      try {
        getStorage().removeItem(key)
      } catch {
        // Nothing useful to do.
      }
    },
  }
}

/** Keep only values we recognise, so a hand-edited or old save cannot break the app. */
function sanitize(saved: unknown): Partial<Settings> {
  if (typeof saved !== 'object' || saved === null) return {}
  const data = saved as Record<string, unknown>
  const clean: Partial<Settings> = {}
  if (data['language'] === 'id' || data['language'] === 'en') {
    clean.language = data['language']
  }
  if (typeof data['autoSwitchToDeck'] === 'boolean') {
    clean.autoSwitchToDeck = data['autoSwitchToDeck']
  }
  const motion = data['reducedMotion']
  if (motion === 'system' || motion === 'on' || motion === 'off') {
    clean.reducedMotion = motion
  }
  if (typeof data['sound'] === 'boolean') clean.sound = data['sound']
  if (typeof data['haptics'] === 'boolean') clean.haptics = data['haptics']
  return clean
}

/**
 * `getStorage` is a parameter so tests can pass a fake; by default it is the browser's
 * localStorage. `defaultLanguage` is used on the first visit, before anything is saved.
 */
export function createSettingsStore(
  getStorage: () => StateStorage = () => localStorage,
  defaultLanguage: Language = DEFAULT_SETTINGS.language,
): SettingsStoreApi {
  return createStore<SettingsStore>()(
    persist(
      (set) => ({
        ...DEFAULT_SETTINGS,
        language: defaultLanguage,
        setLanguage: (language) => set({ language }),
        setAutoSwitchToDeck: (autoSwitchToDeck) => set({ autoSwitchToDeck }),
        setReducedMotion: (reducedMotion) => set({ reducedMotion }),
        setSound: (sound) => set({ sound }),
        setHaptics: (haptics) => set({ haptics }),
      }),
      {
        name: SETTINGS_STORAGE_KEY,
        storage: createJSONStorage(() => safeStorage(getStorage)),
        partialize: (state): Settings => ({
          language: state.language,
          autoSwitchToDeck: state.autoSwitchToDeck,
          reducedMotion: state.reducedMotion,
          sound: state.sound,
          haptics: state.haptics,
        }),
        merge: (saved, current) => ({ ...current, ...sanitize(saved) }),
      },
    ),
  )
}
