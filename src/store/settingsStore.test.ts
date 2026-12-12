import type { StateStorage } from 'zustand/middleware'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
  createSettingsStore,
} from './settingsStore'

function memoryStorage(
  initial?: string,
): StateStorage & { data: Map<string, string> } {
  const data = new Map<string, string>()
  if (initial !== undefined) data.set(SETTINGS_STORAGE_KEY, initial)
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  }
}

const throwingStorage: StateStorage = {
  getItem() {
    throw new Error('blocked')
  },
  setItem() {
    throw new Error('blocked')
  },
  removeItem() {
    throw new Error('blocked')
  },
}

describe('settingsStore', () => {
  it('starts with the defaults', () => {
    const store = createSettingsStore(() => memoryStorage())
    expect(store.getState()).toMatchObject(DEFAULT_SETTINGS)
  })

  it('uses the given default language on a first visit, but a saved one wins', () => {
    const storage = memoryStorage()
    expect(createSettingsStore(() => storage, 'en').getState().language).toBe(
      'en',
    )
    const first = createSettingsStore(() => storage, 'en')
    first.getState().setLanguage('id')
    expect(createSettingsStore(() => storage, 'en').getState().language).toBe(
      'id',
    )
  })

  it('saves changes and loads them again', () => {
    const storage = memoryStorage()
    const first = createSettingsStore(() => storage)
    first.getState().setLanguage('en')
    first.getState().setAutoSwitchToDeck(false)
    first.getState().setReducedMotion('on')

    const second = createSettingsStore(() => storage)
    expect(second.getState()).toMatchObject({
      language: 'en',
      autoSwitchToDeck: false,
      reducedMotion: 'on',
    })
  })

  it('stores only the settings, not the actions', () => {
    const storage = memoryStorage()
    createSettingsStore(() => storage)
      .getState()
      .setLanguage('en')
    const saved = JSON.parse(
      storage.data.get(SETTINGS_STORAGE_KEY) ?? '{}',
    ) as {
      state: Record<string, unknown>
    }
    expect(Object.keys(saved.state).sort()).toEqual([
      'autoSwitchToDeck',
      'coachSeen',
      'haptics',
      'language',
      'ping',
      'reducedMotion',
      'sound',
      'turnSpeed',
      'volume',
    ])
  })

  it('keeps working when storage throws', () => {
    const store = createSettingsStore(() => throwingStorage)
    expect(store.getState()).toMatchObject(DEFAULT_SETTINGS)
    expect(() => store.getState().setLanguage('en')).not.toThrow()
    expect(store.getState().language).toBe('en')
  })

  it('keeps working when localStorage does not exist at all', () => {
    // In the node test environment the default getter hits a missing global.
    const store = createSettingsStore()
    store.getState().setReducedMotion('off')
    expect(store.getState().reducedMotion).toBe('off')
  })

  it('falls back to defaults for corrupt data', () => {
    const store = createSettingsStore(() => memoryStorage('{not json'))
    expect(store.getState()).toMatchObject(DEFAULT_SETTINGS)
  })

  it('ignores values it does not recognise but keeps the good ones', () => {
    const saved = JSON.stringify({
      state: { language: 'xx', autoSwitchToDeck: 'yes', reducedMotion: 'on' },
      version: 0,
    })
    const store = createSettingsStore(() => memoryStorage(saved))
    expect(store.getState()).toMatchObject({
      language: DEFAULT_SETTINGS.language,
      autoSwitchToDeck: DEFAULT_SETTINGS.autoSwitchToDeck,
      reducedMotion: 'on',
    })
  })

  it('remembers the sound and vibration switches, and ignores bad values', () => {
    const storage = memoryStorage()
    const first = createSettingsStore(() => storage)
    first.getState().setSound(false)
    first.getState().setHaptics(false)
    expect(createSettingsStore(() => storage).getState()).toMatchObject({
      sound: false,
      haptics: false,
    })
    const bad = JSON.stringify({
      state: { sound: 'loud', haptics: 1 },
      version: 0,
    })
    expect(
      createSettingsStore(() => memoryStorage(bad)).getState(),
    ).toMatchObject({ sound: true, haptics: true })
  })

  it('turns a saved "auto switch" from the old default off, once', () => {
    const old = JSON.stringify({
      state: { autoSwitchToDeck: true, language: 'id' },
      version: 0,
    })
    expect(
      createSettingsStore(() => memoryStorage(old)).getState().autoSwitchToDeck,
    ).toBe(false)
    const current = JSON.stringify({
      state: { autoSwitchToDeck: true },
      version: 1,
    })
    expect(
      createSettingsStore(() => memoryStorage(current)).getState()
        .autoSwitchToDeck,
    ).toBe(true)
  })

  it('remembers that the battle tips were seen', () => {
    const storage = memoryStorage()
    createSettingsStore(() => storage)
      .getState()
      .setCoachSeen(true)
    expect(createSettingsStore(() => storage).getState().coachSeen).toBe(true)
  })

  it('ignores saved data that is not an object', () => {
    const saved = JSON.stringify({ state: 'oops', version: 0 })
    const store = createSettingsStore(() => memoryStorage(saved))
    expect(store.getState()).toMatchObject(DEFAULT_SETTINGS)
  })
})
