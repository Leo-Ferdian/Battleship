import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStores } from '../../app/stores'
import { Button } from '../../components/Button/Button'
import { FLEET } from '../../engine'
import { Modal } from '../../components/Modal/Modal'
import { ShipSprite } from '../../components/ShipSprite/ShipSprite'
import styles from './HowToPlayModal.module.css'

/** Each shortcut and the keys that do it. Key names are the same in every language. */
const KEYS = [
  ['fire', ['Enter']],
  ['cancel', ['Esc']],
  ['view', ['V', 'Tab']],
  ['rotate', ['R']],
  ['skip', ['Space']],
  ['arrows', ['←', '↑', '→', '↓']],
] as const

const RULES = ['board', 'fleet', 'placement', 'turns', 'win'] as const

/** The three board markers, drawn the same way they look on the board. */
function Marker({ kind }: { kind: 'miss' | 'hit' | 'sunk' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      aria-hidden="true"
      className={styles['marker']}
    >
      {kind === 'miss' && (
        <circle cx="12" cy="12" r="3.5" fill="var(--color-accent)" />
      )}
      {kind === 'hit' && (
        <path
          d="M6 6L18 18M18 6L6 18"
          stroke="var(--color-danger)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      )}
      {kind === 'sunk' && (
        <>
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="2"
            fill="var(--color-danger)"
          />
          <path
            d="M7 7L17 17M17 7L7 17"
            stroke="var(--color-on-danger)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  )
}

export function HowToPlayModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { t } = useTranslation()
  const { settings } = useStores()
  const [replayed, setReplayed] = useState(false)

  return (
    <Modal open={open} onClose={onClose} title={t('howto.title')}>
      <p className={styles['goal']}>{t('howto.goal')}</p>
      <ul className={styles['rules']}>
        {RULES.map((rule) => (
          <li key={rule}>{t(`howto.rules.${rule}`)}</li>
        ))}
      </ul>
      <h3 className={styles['subtitle']}>{t('howto.fleetTitle')}</h3>
      <ul className={styles['fleet']}>
        {FLEET.map((ship) => (
          <li key={ship.type}>
            <span>
              {t('a11y.ship', {
                ship: t(`ships.${ship.type}`),
                length: ship.length,
              })}
            </span>
            <ShipSprite
              type={ship.type}
              decorative
              {...(styles['ship'] === undefined
                ? {}
                : { className: styles['ship'] })}
            />
          </li>
        ))}
      </ul>
      <h3 className={styles['subtitle']}>{t('howto.markersTitle')}</h3>
      <ul className={styles['markers']}>
        {(['miss', 'hit', 'sunk'] as const).map((kind) => (
          <li key={kind}>
            <Marker kind={kind} />
            <span>{t(`howto.markers.${kind}`)}</span>
          </li>
        ))}
      </ul>
      <h3 className={styles['subtitle']}>{t('howto.keysTitle')}</h3>
      <dl className={styles['keys']}>
        {KEYS.map(([action, keys]) => (
          <div key={action} className={styles['keyRow']}>
            <dt>
              {keys.map((key) => (
                <kbd key={key}>{key}</kbd>
              ))}
            </dt>
            <dd>{t(`howto.keys.${action}`)}</dd>
          </div>
        ))}
      </dl>
      <div className={styles['replay']}>
        <Button
          variant="ghost"
          onClick={() => {
            settings.getState().setCoachSeen(false)
            setReplayed(true)
          }}
        >
          {t('howto.replayCoach')}
        </Button>
        {replayed && (
          <p role="status" className={styles['replayDone']}>
            {t('howto.replayDone')}
          </p>
        )}
      </div>
    </Modal>
  )
}
