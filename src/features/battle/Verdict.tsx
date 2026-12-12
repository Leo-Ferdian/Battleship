import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useReducedMotion } from '../../animation/useReducedMotion'
import { useController } from '../../app/controller'
import styles from './Verdict.module.css'

/** Time before the report line, before the typing starts, and between two keystrokes. */
const REPORT_AT_MS = 300
const TYPE_AT_MS = 800
const KEY_MS = 85
/** Pause after the last letter before the answer appears. */
const ANSWER_GAP_MS = 120

/**
 * The moment the last ship goes down, as a terminal report: the screen dims, a status line
 * appears, the verdict is typed out key by key, and the answer comes with a chirp or a buzz.
 * Screen readers already hear the result in the log, so none of this is read out.
 */
export function Verdict({ won }: { won: boolean }) {
  const { t } = useTranslation()
  const { sound } = useController()
  const reduced = useReducedMotion()
  const word = t(won ? 'result.stampWin' : 'result.stampLose')
  const [typed, setTyped] = useState(0)
  const [report, setReport] = useState(false)
  const [answer, setAnswer] = useState(false)

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    const at = (ms: number, run: () => void) =>
      void timers.push(setTimeout(run, ms))
    const verdictSound = won ? 'granted' : 'denied'

    if (reduced) {
      at(REPORT_AT_MS, () => {
        setReport(true)
        setTyped(word.length)
        setAnswer(true)
        sound.play(verdictSound)
      })
    } else {
      at(REPORT_AT_MS, () => {
        setReport(true)
        sound.play('beep')
      })
      for (let i = 1; i <= word.length; i++) {
        at(TYPE_AT_MS + (i - 1) * KEY_MS, () => {
          setTyped(i)
          if (word.charAt(i - 1) !== ' ') sound.play('key')
        })
      }
      at(TYPE_AT_MS + word.length * KEY_MS + ANSWER_GAP_MS, () => {
        setAnswer(true)
        sound.play(verdictSound)
      })
    }
    return () => timers.forEach(clearTimeout)
  }, [won, word, reduced, sound])

  return (
    <div
      aria-hidden="true"
      className={styles['verdict']}
      data-result={won ? 'win' : 'lose'}
    >
      <div className={styles['scan']} />
      <div className={styles['copy']}>
        <p className={styles['report']} data-on={report}>
          {t('verdict.report')}
        </p>
        {/* The full word is laid out invisibly, so the typing grows to the right in place. */}
        <p className={styles['title']}>
          <span className={styles['ghost']}>{word}</span>
          <span className={styles['typed']}>
            {word.slice(0, typed)}
            <span className={styles['caret']} data-done={answer} />
          </span>
        </p>
        <p className={styles['answer']} data-on={answer}>
          {t(won ? 'verdict.subWin' : 'verdict.subLose')}
        </p>
      </div>
      <p className={styles['skip']} data-on={answer}>
        {t('verdict.skip')}
      </p>
    </div>
  )
}
