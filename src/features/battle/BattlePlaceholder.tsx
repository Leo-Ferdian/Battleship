import { useTranslation } from 'react-i18next'
import { useStores } from '../../app/stores'
import { Button } from '../../components/Button/Button'

/** Stands in for the battle screen until it is built (next step). */
export function BattlePlaceholder() {
  const { t } = useTranslation()
  const { game } = useStores()
  return (
    <main
      style={{
        display: 'grid',
        gap: 'var(--space-4)',
        placeItems: 'center',
        minHeight: '100%',
        alignContent: 'center',
      }}
    >
      <p>{t('placeholder.battle')}</p>
      <Button onClick={() => game.getState().exitToMenu()}>
        {t('common.backToMenu')}
      </Button>
    </main>
  )
}
