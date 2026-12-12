import {
  createJSONStorage,
  persist,
  type StateStorage,
} from 'zustand/middleware'
import { createStore, type StoreApi } from 'zustand/vanilla'
import type { Language } from '../i18n'

export type { Language }

export type ReducedMotion = 'system' | 'on' | 'off'

export type TurnSpeed = 'normal' | 'fast'

export interface Settings {
  language: Language
  autoSwitchToDeck: boolean
  reducedMotion: ReducedMotion
  sound: boolean
  /** 0 to 1; multiplies the master level of every sound. */
  volume: number
  /** A soft radar ping while waiting for your turn. */
  ping: boolean
  haptics: boolean
  turnSpeed: TurnSpeed
  /** True once the first-battle tips have been read or skipped. */
  coachSeen: boolean
}

export interface SettingsActions {
  setLanguage(language: Language): void
  setAutoSwitchToDeck(value: boolean): void
  setReducedMotion(value: ReducedMotion): void
  setSound(value: boolean): void
  setVolume(value: number): void
  setPing(value: boolean): void
  setTurnSpeed(value: TurnSpeed): void
  setHaptics(value: boolean): void
  setCoachSeen(value: boolean): void
}

export type SettingsStore = Settings & SettingsActions
export type SettingsStoreApi = StoreApi<SettingsStore>

/** The version is part of the key, so a future format change can use a new key. */
export const SETTINGS_STORAGE_KEY = 'battleship:settings:v1'

export const DEFAULT_SETTINGS: Settings = {
  language: 'id',
  autoSwitchToDeck: false,
  reducedMotion: 'system',
  sound: true,
  volume: 0.7,
  ping: true,
  haptics: true,
  turnSpeed: 'normal',
  coachSeen: false,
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
  const volume = data['volume']
  if (typeof volume === 'number' && volume >= 0 && volume <= 1)
    clean.volume = volume
  if (typeof data['ping'] === 'boolean') clean.ping = data['ping']
  if (data['turnSpeed'] === 'normal' || data['turnSpeed'] === 'fast')
    clean.turnSpeed = data['turnSpeed']
  if (typeof data['haptics'] === 'boolean') clean.haptics = data['haptics']
  if (typeof data['coachSeen'] === 'boolean')
    clean.coachSeen = data['coachSeen']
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
        setVolume: (volume) =>
          set({ volume: Math.min(1, Math.max(0, volume)) }),
        setPing: (ping) => set({ ping }),
        setTurnSpeed: (turnSpeed) => set({ turnSpeed }),
        setHaptics: (haptics) => set({ haptics }),
        setCoachSeen: (coachSeen) => set({ coachSeen }),
      }),
      {
        name: SETTINGS_STORAGE_KEY,
        storage: createJSONStorage(() => safeStorage(getStorage)),
        partialize: (state): Settings => ({
          language: state.language,
          autoSwitchToDeck: state.autoSwitchToDeck,
          reducedMotion: state.reducedMotion,
          sound: state.sound,
          volume: state.volume,
          ping: state.ping,
          turnSpeed: state.turnSpeed,
          haptics: state.haptics,
          coachSeen: state.coachSeen,
        }),
        // Version 1: the screen no longer switches by itself unless asked. A saved `true`
        // was only the old default, so it is reset once.
        version: 1,
        migrate: (saved, version) =>
          version < 1 && typeof saved === 'object' && saved !== null
            ? { ...saved, autoSwitchToDeck: false }
            : saved,
        merge: (saved, current) => ({ ...current, ...sanitize(saved) }),
      },
    ),
  )
}
