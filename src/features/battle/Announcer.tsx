import { useTranslation } from 'react-i18next'
import type { LogEvent } from '../../store/gameStore'
import { describeLogEvent, isImportantEvent } from './logText'

/**
 * What a screen reader hears. The visible log is not announced itself (it would read old
 * lines again when it scrolls). Instead the newest ordinary line goes to a polite region and
 * the newest sinking or game over to an assertive one, as DESIGN_SYSTEM 6.7 asks.
 */
export function Announcer({ events }: { events: readonly LogEvent[] }) {
  const { t } = useTranslation()
  const polite = events.findLast((event) => !isImportantEvent(event))
  const urgent = events.findLast(isImportantEvent)
  return (
    <div className="sr-only">
      <div aria-live="polite" aria-atomic="true">
        {polite === undefined ? '' : describeLogEvent(polite, t).text}
      </div>
      <div role="alert">
        {urgent === undefined ? '' : describeLogEvent(urgent, t).text}
      </div>
    </div>
  )
}
