import { useTranslation } from 'react-i18next'
import { useController } from '../../app/controller'
import { useGame } from '../../app/stores'
import { Button } from '../../components/Button/Button'
import { Modal } from '../../components/Modal/Modal'
import styles from './CoinTossOverlay.module.css'

/** Shown while the coin is in the air. Skipping (Esc, Close, or the button) ends it early. */
export function CoinTossOverlay() {
  const { t } = useTranslation()
  const { director } = useController()
  const open = useGame((state) => state.game.phase === 'coinToss')
  const first = useGame((state) => state.game.turn)

  return (
    <Modal open={open} onClose={() => director.skip()} title={t('coin.title')}>
      <div aria-hidden="true" className={styles['coin']} />
      <p>{t(`coin.${first}`)}</p>
      <p>{t('coin.hint')}</p>
      <Button variant="primary" onClick={() => director.skip()}>
        {t('coin.skip')}
      </Button>
    </Modal>
  )
}
