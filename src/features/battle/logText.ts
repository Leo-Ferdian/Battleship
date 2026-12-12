import type { TFunction } from 'i18next'
import { formatCoord } from '../../engine'
import type { LogEvent } from '../../store/gameStore'

/** player: your own shots. danger: damage to you. warning: notices. normal: the rest. */
export type LogTone = 'normal' | 'player' | 'danger' | 'warning'

export interface LogLine {
  text: string
  tone: LogTone
  /** A small shape in front of a shot line, matching the board: dot, X or full square. */
  mark?: 'miss' | 'hit' | 'sunk'
}

/** Sinkings and the end of the game interrupt a screen reader; everything else waits its turn. */
export function isImportantEvent(event: LogEvent): boolean {
  return (
    event.type === 'gameOver' ||
    (event.type === 'shot' && event.outcome === 'sunk')
  )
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
        event.by === 'player'
          ? 'player'
          : event.outcome !== 'miss'
            ? 'danger'
            : 'normal'
      return { text, tone, mark: event.outcome }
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
