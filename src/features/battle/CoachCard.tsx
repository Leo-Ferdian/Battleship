import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/Button/Button'
import { ConsolePanel } from '../../components/ConsolePanel/ConsolePanel'
import styles from './CoachCard.module.css'

const STEP_KEYS = ['one', 'two', 'three', 'four'] as const
const STEPS = STEP_KEYS.length

/**
 * A few tips for the first battle, one at a time. It never blocks the game: it sits above
 * the log and can be skipped at any step. Once it is finished or skipped it stays away.
 */
export function CoachCard({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation()
  const [step, setStep] = useState(0)
  const last = step === STEPS - 1
  return (
    <ConsolePanel title={t('coach.title')} className={styles['card']}>
      <p className={styles['count']}>
        {t('coach.step', { current: step + 1, total: STEPS })}
      </p>
      <p className={styles['text']}>
        {t(`coach.steps.${STEP_KEYS[step] ?? 'one'}`)}
      </p>
      <div className={styles['actions']}>
        <Button
          variant="primary"
          onClick={() => (last ? onDone() : setStep(step + 1))}
        >
          {t(last ? 'coach.done' : 'coach.next')}
        </Button>
        {!last && (
          <Button variant="ghost" onClick={onDone}>
            {t('coach.skip')}
          </Button>
        )}
      </div>
    </ConsolePanel>
  )
}
