import type { KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { cx } from '../../components/cx'
import type { ViewMode } from '../../store/gameStore'
import styles from './ViewSwitch.module.css'

export interface ViewSwitchProps {
  view: ViewMode
  onChange: (view: ViewMode) => void
  /** The computer shot while the radar was showing. Lights a lamp and says so in words. */
  alert: boolean
}

const VIEWS: readonly ViewMode[] = ['radar', 'deck']

/** Two buttons that choose what the big screen shows. Left and right arrows move between them. */
export function ViewSwitch({ view, onChange, alert }: ViewSwitchProps) {
  const { t } = useTranslation()

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft') onChange('radar')
    else if (event.key === 'ArrowRight') onChange('deck')
    else return
    event.preventDefault()
    event.currentTarget
      .querySelector<HTMLButtonElement>(
        `[data-view="${event.key === 'ArrowLeft' ? 'radar' : 'deck'}"]`,
      )
      ?.focus()
  }

  return (
    <div className={styles['wrap']}>
      <div
        role="group"
        aria-label={t('view.label')}
        className={styles['group']}
        onKeyDown={onKeyDown}
      >
        {VIEWS.map((mode) => (
          <button
            key={mode}
            type="button"
            data-view={mode}
            aria-pressed={view === mode}
            className={cx(styles['button'], view === mode && styles['active'])}
            onClick={() => onChange(mode)}
          >
            {mode === 'deck' && alert && (
              <span aria-hidden="true" className={styles['lamp']} />
            )}
            {t(`view.${mode}`)}
          </button>
        ))}
      </div>
      <p className={styles['alert']} role="status">
        {alert ? t('view.alert') : ''}
      </p>
    </div>
  )
}
