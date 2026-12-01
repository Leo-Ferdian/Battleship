import { createInstance, type i18n as I18n } from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import id from './locales/id.json'

export type Language = 'id' | 'en'

export const LANGUAGES: readonly Language[] = ['id', 'en']

/** First visit: Indonesian browsers get Indonesian, everyone else gets English. */
export function detectLanguage(browserLanguage: string | undefined): Language {
  return browserLanguage?.toLowerCase().startsWith('id') === true ? 'id' : 'en'
}

/** A fresh i18n instance. Tests make their own so they do not share state. */
export function createI18n(language: Language): I18n {
  const instance = createInstance()
  void instance.use(initReactI18next).init({
    lng: language,
    fallbackLng: 'en',
    resources: { id: { translation: id }, en: { translation: en } },
    interpolation: { escapeValue: false }, // React already escapes
    initAsync: false, // resources are bundled, so start up synchronously
  })
  return instance
}
