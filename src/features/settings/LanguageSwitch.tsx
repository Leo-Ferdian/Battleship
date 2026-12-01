import { useTranslation } from 'react-i18next'
import { useSettings, useStores } from '../../app/stores'
import { LANGUAGES, type Language } from '../../i18n'
import { cx } from '../../components/cx'
import styles from './LanguageSwitch.module.css'

/** Two toggle buttons, ID and EN. Switching rewrites all text at once. */
export function LanguageSwitch() {
  const { t } = useTranslation()
  const { settings } = useStores()
  const current = useSettings((state) => state.language)

  return (
    <div
      role="group"
      aria-label={t('menu.language')}
      className={styles['group']}
    >
      {LANGUAGES.map((language: Language) => (
        <button
          key={language}
          type="button"
          className={cx(
            styles['option'],
            current === language && styles['active'],
          )}
          aria-pressed={current === language}
          title={t(`language.${language}`)}
          lang={language}
          onClick={() => settings.getState().setLanguage(language)}
        >
          {t(`language.${language}Short`)}
        </button>
      ))}
    </div>
  )
}
