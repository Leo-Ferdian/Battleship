import { Suspense, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useReducedMotion } from '../animation/useReducedMotion'
import { DevGallery, isGalleryRequested } from '../dev/devRoute'
import { MenuScreen } from '../features/menu/MenuScreen'
import { BattlePlaceholder } from '../features/battle/BattlePlaceholder'
import { PlacementScreen } from '../features/placement/PlacementScreen'
import { useGame, useSettings, useStores } from './stores'

/** Keep i18next and the <html lang> attribute in step with the language setting. */
function useLanguageSync(): void {
  const { i18n } = useTranslation()
  const language = useSettings((state) => state.language)
  useEffect(() => {
    if (i18n.language !== language) void i18n.changeLanguage(language)
    document.documentElement.lang = language
  }, [i18n, language])
}

/** Tell the stylesheet whether to tone down motion. */
function useReducedMotionAttribute(): void {
  const reduced = useReducedMotion()
  useEffect(() => {
    document.documentElement.dataset['reducedMotion'] = String(reduced)
  }, [reduced])
}

export function App() {
  useLanguageSync()
  useReducedMotionAttribute()
  const { game } = useStores()
  const phase = useGame((state) => state.game.phase)

  if (DevGallery !== null && isGalleryRequested()) {
    return (
      <Suspense fallback={null}>
        <DevGallery />
      </Suspense>
    )
  }

  if (phase === 'menu') {
    return (
      <MenuScreen onStart={() => game.getState().newGame(Date.now() >>> 0)} />
    )
  }
  if (phase === 'placement') return <PlacementScreen />
  return <BattlePlaceholder />
}
