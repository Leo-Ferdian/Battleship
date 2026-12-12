import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ConsolePanel } from '../../components/ConsolePanel/ConsolePanel'
import type { LogEvent } from '../../store/gameStore'
import { describeLogEvent } from './logText'
import styles from './CommLog.module.css'

/** The radio log. New lines are announced politely and the list stays scrolled to the end. */
export function CommLog({
  events,
  drawer,
}: {
  events: readonly LogEvent[]
  drawer?: { defaultOpen: boolean } | undefined
}) {
  const { t } = useTranslation()
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const list = listRef.current
    if (list !== null) list.scrollTop = list.scrollHeight
  }, [events.length])

  return (
    <ConsolePanel
      title={t('battle.log.title')}
      className={styles['panel']}
      drawer={drawer}
    >
      <div
        ref={listRef}
        role="log"
        // Spoken by the Announcer instead, so scrolling never re-reads old lines.
        aria-live="off"
        // Scrollable regions must be reachable by keyboard.
        tabIndex={0}
        aria-label={t('battle.log.title')}
        className={styles['list']}
      >
        <ol className={styles['items']}>
          {events.map((event, index) => {
            const line = describeLogEvent(event, t)
            return (
              <li key={index} className={styles['line']} data-tone={line.tone}>
                {line.mark !== undefined && (
                  <span
                    aria-hidden="true"
                    className={styles['mark']}
                    data-mark={line.mark}
                  />
                )}
                <span>{line.text}</span>
              </li>
            )
          })}
        </ol>
      </div>
    </ConsolePanel>
  )
}
