import { useEffect } from 'react'
import { cx } from '../cx'
import styles from './Toast.module.css'

export interface ToastProps {
  /** Already translated. */
  message: string
  tone?: 'info' | 'warning'
  onDismiss: () => void
  /** How long it stays, in milliseconds. */
  durationMs?: number
}

/** A short message that disappears by itself. Use it sparingly. */
export function Toast({
  message,
  tone = 'info',
  onDismiss,
  durationMs = 2000,
}: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, durationMs)
    return () => clearTimeout(timer)
  }, [message, durationMs, onDismiss])

  return (
    <div
      role="status"
      className={cx(styles['toast'], tone === 'warning' && styles['warning'])}
    >
      {message}
    </div>
  )
}
