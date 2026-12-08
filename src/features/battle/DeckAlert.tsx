import { useTranslation } from 'react-i18next'
import { Button } from '../../components/Button/Button'
import styles from './DeckAlert.module.css'

export interface DeckAlertProps {
  /** The computer shot while the radar was showing. */
  active: boolean
  onShowDeck: () => void
  onDismiss: () => void
}

/**
 * A warning plate at the top of the big screen. The wrapper is always on the page so screen
 * readers pick up the plate when it appears; the plate itself comes and goes.
 */
export function DeckAlert({ active, onShowDeck, onDismiss }: DeckAlertProps) {
  const { t } = useTranslation()
  return (
    <div role="status" className={styles['slot']}>
      {active && (
        <div className={styles['plate']}>
          <span aria-hidden="true" className={styles['icon']} />
          <div className={styles['text']}>
            <p className={styles['title']}>{t('view.alertTitle')}</p>
            <p className={styles['message']}>{t('view.alert')}</p>
          </div>
          <Button variant="secondary" onClick={onShowDeck}>
            {t('view.alertAction')}
          </Button>
          <button
            type="button"
            className={styles['close']}
            aria-label={t('view.alertDismiss')}
            onClick={onDismiss}
          >
            <span aria-hidden="true" className={styles['cross']} />
          </button>
        </div>
      )}
    </div>
  )
}
