import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useSettings, useStores } from '../../app/stores'
import { Modal } from '../../components/Modal/Modal'
import type { ReducedMotion, TurnSpeed } from '../../store/settingsStore'
import { LanguageSwitch } from './LanguageSwitch'
import styles from './SettingsModal.module.css'

const MOTION_OPTIONS: readonly ReducedMotion[] = ['system', 'on', 'off']
const SPEED_OPTIONS: readonly TurnSpeed[] = ['normal', 'fast']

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
  const volume = useSettings((state) => state.volume)
  const ping = useSettings((state) => state.ping)
  const turnSpeed = useSettings((state) => state.turnSpeed)
  const speedHintId = useId()
  const soundHintId = useId()
  const autoSwitchHintId = useId()
  const motionHintId = useId()

  return (
    <Modal open={open} onClose={onClose} title={t('settings.title')}>
      <div className={styles['field']}>
        <span className={styles['label']}>{t('settings.language')}</span>
        <LanguageSwitch />
      </div>

      <fieldset className={styles['field']} aria-describedby={speedHintId}>
        <legend className={styles['label']}>{t('settings.turnSpeed')}</legend>
        <div className={styles['choices']}>
          {SPEED_OPTIONS.map((option) => (
            <label key={option} className={styles['check']}>
              <input
                type="radio"
                name="turn-speed"
                value={option}
                checked={turnSpeed === option}
                onChange={() => settings.getState().setTurnSpeed(option)}
              />
              <span>{t(`settings.speed.${option}`)}</span>
            </label>
          ))}
        </div>
        <p id={speedHintId} className={styles['hint']}>
          {t('settings.turnSpeedHint')}
        </p>
      </fieldset>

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
        <label className={styles['slider']}>
          <span>{t('settings.volume')}</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(volume * 100)}
            disabled={!sound}
            onChange={(event) =>
              settings.getState().setVolume(Number(event.target.value) / 100)
            }
          />
        </label>
        <label className={styles['check']}>
          <input
            type="checkbox"
            checked={ping}
            disabled={!sound}
            onChange={(event) =>
              settings.getState().setPing(event.target.checked)
            }
          />
          <span>{t('settings.ping')}</span>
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
