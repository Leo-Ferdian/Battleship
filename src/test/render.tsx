import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { I18nextProvider } from 'react-i18next'
import type { StateStorage } from 'zustand/middleware'
import { StoresProvider } from '../app/StoresProvider'
import { createI18n, type Language } from '../i18n'
import { createGameStore } from '../store/gameStore'
import { createSettingsStore } from '../store/settingsStore'

export function memoryStorage(): StateStorage & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  }
}

export interface TestEnv {
  storage: ReturnType<typeof memoryStorage>
  settings: ReturnType<typeof createSettingsStore>
  game: ReturnType<typeof createGameStore>
  i18n: ReturnType<typeof createI18n>
}

export function createTestEnv(
  options: {
    language?: Language
    storage?: ReturnType<typeof memoryStorage>
  } = {},
): TestEnv {
  const storage = options.storage ?? memoryStorage()
  const settings = createSettingsStore(() => storage, options.language ?? 'id')
  const game = createGameStore()
  const i18n = createI18n(settings.getState().language)
  return { storage, settings, game, i18n }
}

/** Render with fresh stores and a fresh i18n instance, like main.tsx does. */
export function renderWithEnv(
  ui: ReactElement,
  env: TestEnv = createTestEnv(),
) {
  const result = render(
    <I18nextProvider i18n={env.i18n}>
      <StoresProvider stores={{ settings: env.settings, game: env.game }}>
        {ui}
      </StoresProvider>
    </I18nextProvider>,
  )
  return { ...env, ...result }
}
