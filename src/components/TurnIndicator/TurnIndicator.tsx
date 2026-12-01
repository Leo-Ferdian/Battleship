import { useTranslation } from 'react-i18next'
import type { Side } from '../../engine'
import { cx } from '../cx'
import styles from './TurnIndicator.module.css'

/** Whose turn it is. The words are always there, so colour is never the only signal. */
export function TurnIndicator({ side }: { side: Side }) {
  const { t } = useTranslation()
  return (
    <div className={styles['indicator']} role="status">
      <span
        aria-hidden="true"
        className={cx(styles['marker'], side === 'ai' && styles['ai'])}
      />
      <span className={styles['text']}>{t(`turn.${side}`)}</span>
    </div>
  )
}
