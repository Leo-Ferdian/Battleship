import { useId, type ReactNode } from 'react'
import { cx } from '../cx'
import styles from './ConsolePanel.module.css'

export interface ConsolePanelProps {
  /** Already translated. */
  title: string
  children: ReactNode
  className?: string | undefined
}

/** A titled box on the console. The title names the region for screen readers. */
export function ConsolePanel({
  title,
  children,
  className,
}: ConsolePanelProps) {
  const titleId = useId()
  return (
    <section
      className={cx(styles['panel'], className)}
      aria-labelledby={titleId}
    >
      <h2 id={titleId} className={styles['title']}>
        {title}
      </h2>
      {children}
    </section>
  )
}
