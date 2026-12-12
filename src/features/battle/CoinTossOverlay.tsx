import { useEffect, useState, type CSSProperties } from 'react'
import type { Side } from '../../engine'
import { useTranslation } from 'react-i18next'
import { MOTION_MS } from '../../animation/timings'
import { useReducedMotion } from '../../animation/useReducedMotion'
import { useController } from '../../app/controller'
import { useGame } from '../../app/stores'
import { Button } from '../../components/Button/Button'
import { Modal } from '../../components/Modal/Modal'
import styles from './CoinTossOverlay.module.css'

/**
 * Shown for the coin toss: the coin spins and lands on a side, then the result is shown big
 * for a moment, with a thin bar running down to the start of the game. The game closes it by
 * itself; skipping (Esc, Close, or the button) ends it early. With reduced motion the coin
 * does not spin: the result is there from the start.
 */
export function CoinTossOverlay() {
  const { t } = useTranslation()
  const { director } = useController()
  const open = useGame((state) => state.game.phase === 'coinToss')
  const first = useGame((state) => state.game.turn)

  return (
    <Modal open={open} onClose={() => director.skip()} title={t('coin.title')}>
      {/* Mounted only while open, so every toss starts from a fresh coin. */}
      {open && <Coin first={first} />}
      <Button variant="primary" onClick={() => director.skip()}>
        {t('coin.skip')}
      </Button>
    </Modal>
  )
}

function Coin({ first }: { first: Side }) {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  const [spun, setSpun] = useState(false)
  useEffect(() => {
    if (reduced) return
    const timer = setTimeout(() => setSpun(true), MOTION_MS.coin)
    return () => clearTimeout(timer)
  }, [reduced])
  const landed = reduced || spun

  return (
    <>
      <div
        aria-hidden="true"
        className={styles['coin']}
        data-landed={landed}
        data-first={first}
        data-still={reduced}
      >
        <span className={styles['face']} data-face="player">
          {t('coin.face.player')}
        </span>
        <span className={styles['face']} data-face="ai">
          {t('coin.face.ai')}
        </span>
      </div>
      <p role="status" className={styles['result']} data-shown={landed}>
        {landed ? t(`coin.${first}`) : ''}
      </p>
      <div
        aria-hidden="true"
        className={styles['bar']}
        style={{ '--hold': `${MOTION_MS.coinHold}ms` } as CSSProperties}
        data-running={landed}
      />
      <p className={styles['hint']}>{t('coin.hint')}</p>
    </>
  )
}
