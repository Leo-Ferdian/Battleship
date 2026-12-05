/* eslint-disable react-refresh/only-export-components -- test helpers, never hot-reloaded */
import { render } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'
import type { StateStorage } from 'zustand/middleware'
import { ControllerProvider } from '../app/ControllerProvider'
import type { Controller } from '../app/controller'
import { StoresProvider } from '../app/StoresProvider'
import {
  createInstantDirector,
  type AnimationDirector,
} from '../animation/director'
import { createVisualDirector } from '../animation/visualDirector'
import {
  createSeededRng,
  huntTargetStrategy,
  type ShotStrategy,
} from '../engine'
import { createSilentPlayer } from '../audio/player'
import { createTurnController } from '../store/turnController'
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
  services: Controller
}

export function createTestEnv(
  options: {
    language?: Language
    storage?: ReturnType<typeof memoryStorage>
    /** Defaults to an instant director, so whole turns finish immediately. */
    director?: AnimationDirector
    strategy?: ShotStrategy
  } = {},
): TestEnv {
  const storage = options.storage ?? memoryStorage()
  const settings = createSettingsStore(() => storage, options.language ?? 'id')
  const game = createGameStore()
  const i18n = createI18n(settings.getState().language)
  const director = createVisualDirector(
    options.director ?? createInstantDirector(),
  )
  const controller = createTurnController({
    director,
    rng: createSeededRng(1),
    strategy: options.strategy ?? huntTargetStrategy,
    store: game,
    getSettings: () => settings.getState(),
  })
  return {
    storage,
    settings,
    game,
    i18n,
    services: {
      controller,
      director,
      effects: director,
      sound: createSilentPlayer(),
    },
  }
}

/** The same providers as renderWithEnv, for use with `rerender`. */
export function I18nWrap({
  env,
  children,
}: {
  env: TestEnv
  children: ReactNode
}) {
  return (
    <I18nextProvider i18n={env.i18n}>
      <StoresProvider stores={{ settings: env.settings, game: env.game }}>
        <ControllerProvider value={env.services}>{children}</ControllerProvider>
      </StoresProvider>
    </I18nextProvider>
  )
}

/** Render with fresh stores and a fresh i18n instance, like main.tsx does. */
export function renderWithEnv(
  ui: ReactElement,
  env: TestEnv = createTestEnv(),
) {
  const result = render(
    <I18nextProvider i18n={env.i18n}>
      <StoresProvider stores={{ settings: env.settings, game: env.game }}>
        <ControllerProvider value={env.services}>{ui}</ControllerProvider>
      </StoresProvider>
    </I18nextProvider>,
  )
  return { ...env, ...result }
}
