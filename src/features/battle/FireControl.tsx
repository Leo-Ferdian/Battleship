import { useTranslation } from 'react-i18next'
import { Button } from '../../components/Button/Button'
import { ConsolePanel } from '../../components/ConsolePanel/ConsolePanel'
import { formatCoord, type Coord } from '../../engine'
import styles from './FireControl.module.css'

export interface FireControlProps {
  target: Coord | null
  /** True when firing is not possible right now. The button stays active and explains. */
  dimmed: boolean
  onFire: () => void
}

/** The target readout and the Fire button. The button is never switched off. */
export function FireControl({ target, dimmed, onFire }: FireControlProps) {
  const { t } = useTranslation()
  return (
    <ConsolePanel title={t('fire.title')}>
      <p className={styles['target']}>
        <span className={styles['label']}>{t('fire.target')}</span>
        <span className={styles['value']}>
          {target === null ? t('fire.none') : formatCoord(target)}
        </span>
      </p>
      <Button
        variant="primary"
        className={styles['fire']}
        data-dimmed={dimmed}
        onClick={onFire}
      >
        {t('fire.button')}
      </Button>
      <p className={styles['hint']}>{t('fire.hint')}</p>
    </ConsolePanel>
  )
}
