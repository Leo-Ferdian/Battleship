import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import '@fontsource/ibm-plex-sans/400.css'
import './styles/tokens.css'
import './styles/global.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nextProvider } from 'react-i18next'
import { applyMotionTokens } from './animation/timings'
import { App } from './app/App'
import { ControllerProvider } from './app/ControllerProvider'
import { createServices } from './app/services'
import { StoresProvider } from './app/StoresProvider'
import { createI18n, detectLanguage } from './i18n'
import { createGameStore } from './store/gameStore'
import { createSettingsStore } from './store/settingsStore'

applyMotionTokens(document.documentElement.style)

const settings = createSettingsStore(
  undefined,
  detectLanguage(navigator.language),
)
const game = createGameStore()
const services = createServices({ settings, game })
const i18n = createI18n(settings.getState().language)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <StoresProvider stores={{ settings, game }}>
        <ControllerProvider value={services}>
          <App />
        </ControllerProvider>
      </StoresProvider>
    </I18nextProvider>
  </StrictMode>,
)
