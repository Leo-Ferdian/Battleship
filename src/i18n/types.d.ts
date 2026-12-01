import 'i18next'
import type id from './locales/id.json'

// Makes t('menu.start') type-checked: a mistyped key fails at compile time.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: { translation: typeof id }
  }
}
