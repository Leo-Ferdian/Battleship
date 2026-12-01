import { useTranslation } from 'react-i18next'
import { useStores } from '../../app/stores'
import { Button } from '../../components/Button/Button'

/** Stands in for the placement screen until it is built. */
export function PlacementPlaceholder() {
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
      <p>{t('placeholder.placement')}</p>
      <Button onClick={() => game.getState().exitToMenu()}>
        {t('common.backToMenu')}
      </Button>
    </main>
  )
}
