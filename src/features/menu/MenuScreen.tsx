import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/Button/Button'
import { RadarBackdrop } from './RadarBackdrop'
import { HowToPlayModal } from '../howto/HowToPlayModal'
import { LanguageSwitch } from '../settings/LanguageSwitch'
import { SettingsModal } from '../settings/SettingsModal'
import styles from './MenuScreen.module.css'

type OpenModal = 'howto' | 'settings' | null

export function MenuScreen({ onStart }: { onStart: () => void }) {
  const { t } = useTranslation()
  const [modal, setModal] = useState<OpenModal>(null)
  const close = () => setModal(null)

  return (
    <main className={styles['screen']}>
      <RadarBackdrop />

      <div className={styles['center']}>
        <h1 className={styles['title']}>{t('app.title')}</h1>
        <div className={styles['actions']}>
          <Button variant="primary" onClick={onStart}>
            {t('menu.start')}
          </Button>
          <Button onClick={() => setModal('howto')}>
            {t('menu.howToPlay')}
          </Button>
          <Button onClick={() => setModal('settings')}>
            {t('menu.settings')}
          </Button>
        </div>
      </div>

      <div className={styles['language']}>
        <span className={styles['languageLabel']}>{t('menu.language')}</span>
        <LanguageSwitch />
      </div>

      <HowToPlayModal open={modal === 'howto'} onClose={close} />
      <SettingsModal open={modal === 'settings'} onClose={close} />
    </main>
  )
}
