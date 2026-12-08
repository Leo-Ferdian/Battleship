import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import type { Side } from '../../engine'
import { cx } from '../cx'
import styles from './TurnIndicator.module.css'

/** Whose turn it is. The words are always there, so colour is never the only signal. */
function label(
  t: TFunction,
  side: Side,
  status: TurnStatus | undefined,
): string {
  if (side === 'player') {
    return status === 'busy' ? t('turn.status.player.busy') : t('turn.player')
  }
  switch (status) {
    case 'thinking':
      return t('turn.status.ai.thinking')
    case 'firing':
      return t('turn.status.ai.firing')
    default:
      return t('turn.ai')
  }
}

export type TurnStatus = 'idle' | 'busy' | 'thinking' | 'firing'

/**
 * Whose turn it is, and what is happening in it. Without a status it just names the side.
 */
export function TurnIndicator({
  side,
  status,
}: {
  side: Side
  status?: TurnStatus
}) {
  const { t } = useTranslation()
  return (
    <div className={styles['indicator']} role="status">
      <span
        aria-hidden="true"
        className={cx(styles['marker'], side === 'ai' && styles['ai'])}
      />
      <span className={styles['text']}>{label(t, side, status)}</span>
    </div>
  )
}
