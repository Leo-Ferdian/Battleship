import { useId, type ReactNode } from 'react'
import { cx } from '../cx'
import styles from './ConsolePanel.module.css'

export interface ConsolePanelProps {
  /** Already translated. */
  title: string
  children: ReactNode
  className?: string | undefined
  /**
   * Turn the panel into a drawer on small screens: the title becomes a button that opens
   * and closes it. Starts open if `defaultOpen` is true.
   */
  drawer?: { defaultOpen: boolean } | undefined
}

/** A titled box on the console. The title names the region for screen readers. */
export function ConsolePanel({
  title,
  children,
  className,
  drawer,
}: ConsolePanelProps) {
  const titleId = useId()
  if (drawer !== undefined) {
    return (
      <details
        className={cx(styles['panel'], styles['drawer'], className)}
        open={drawer.defaultOpen}
      >
        <summary className={styles['summary']}>
          <h2 className={styles['title']}>{title}</h2>
        </summary>
        {children}
      </details>
    )
  }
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
