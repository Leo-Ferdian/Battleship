import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useSettings, useStores } from '../../app/stores'
import { Modal } from '../../components/Modal/Modal'
import type { ReducedMotion } from '../../store/settingsStore'
import { LanguageSwitch } from './LanguageSwitch'
import styles from './SettingsModal.module.css'

const MOTION_OPTIONS: readonly ReducedMotion[] = ['system', 'on', 'off']

export function SettingsModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { t } = useTranslation()
  const { settings } = useStores()
  const autoSwitch = useSettings((state) => state.autoSwitchToDeck)
  const reducedMotion = useSettings((state) => state.reducedMotion)
  const sound = useSettings((state) => state.sound)
  const haptics = useSettings((state) => state.haptics)
  const soundHintId = useId()
  const autoSwitchHintId = useId()
  const motionHintId = useId()

  return (
    <Modal open={open} onClose={onClose} title={t('settings.title')}>
      <div className={styles['field']}>
        <span className={styles['label']}>{t('settings.language')}</span>
        <LanguageSwitch />
      </div>

      <div className={styles['field']}>
        <label className={styles['check']}>
          <input
            type="checkbox"
            checked={autoSwitch}
            aria-describedby={autoSwitchHintId}
            onChange={(event) =>
              settings.getState().setAutoSwitchToDeck(event.target.checked)
            }
          />
          <span>{t('settings.autoSwitch')}</span>
        </label>
        <p id={autoSwitchHintId} className={styles['hint']}>
          {t('settings.autoSwitchHint')}
        </p>
      </div>

      <div className={styles['field']}>
        <label className={styles['check']}>
          <input
            type="checkbox"
            checked={sound}
            onChange={(event) =>
              settings.getState().setSound(event.target.checked)
            }
          />
          <span>{t('settings.sound')}</span>
        </label>
        <label className={styles['check']}>
          <input
            type="checkbox"
            checked={haptics}
            aria-describedby={soundHintId}
            onChange={(event) =>
              settings.getState().setHaptics(event.target.checked)
            }
          />
          <span>{t('settings.haptics')}</span>
        </label>
        <p id={soundHintId} className={styles['hint']}>
          {t('settings.hapticsHint')}
        </p>
      </div>

      <fieldset className={styles['field']} aria-describedby={motionHintId}>
        <legend className={styles['label']}>
          {t('settings.reducedMotion')}
        </legend>
        <div className={styles['choices']}>
          {MOTION_OPTIONS.map((option) => (
            <label key={option} className={styles['check']}>
              <input
                type="radio"
                name="reduced-motion"
                value={option}
                checked={reducedMotion === option}
                onChange={() => settings.getState().setReducedMotion(option)}
              />
              <span>{t(`settings.motion.${option}`)}</span>
            </label>
          ))}
        </div>
        <p id={motionHintId} className={styles['hint']}>
          {t('settings.reducedMotionHint')}
        </p>
      </fieldset>
    </Modal>
  )
}
