import type { TFunction } from 'i18next'
import { formatCoord } from '../../engine'
import type { LogEvent } from '../../store/gameStore'

export type LogTone = 'normal' | 'danger' | 'warning'

export interface LogLine {
  text: string
  tone: LogTone
}

/** Turn one stored log event into a line of text in the current language. */
export function describeLogEvent(event: LogEvent, t: TFunction): LogLine {
  switch (event.type) {
    case 'coinToss':
      return { text: t(`log.coinToss.${event.first}`), tone: 'normal' }
    case 'targetLocked':
      return {
        text: t('log.targetLocked', { coord: formatCoord(event.coord) }),
        tone: 'normal',
      }
    case 'shot': {
      const text = t(`log.shot.${event.by}.${event.outcome}`, {
        coord: formatCoord(event.coord),
        ship: event.shipType === undefined ? '' : t(`ships.${event.shipType}`),
      })
      const tone: LogTone =
        event.by === 'ai' && event.outcome !== 'miss' ? 'danger' : 'normal'
      return { text, tone }
    }
    case 'notice':
      return {
        text: t(`log.notice.${event.code}`, {
          coord: event.coord === undefined ? '' : formatCoord(event.coord),
        }),
        tone: 'warning',
      }
    case 'gameOver':
      return { text: t(`log.gameOver.${event.winner}`), tone: 'normal' }
  }
}
