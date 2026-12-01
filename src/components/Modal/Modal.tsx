import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../Button/Button'
import styles from './Modal.module.css'

export interface ModalProps {
  open: boolean
  onClose: () => void
  /** Already translated. */
  title: string
  children: ReactNode
}

/**
 * A dialog built on the native <dialog> element: the browser traps focus inside it and
 * Esc asks to close it. We keep `open` as the single source of truth, and put focus back
 * on whatever opened the dialog once it closes.
 */
export function Modal({ open, onClose, title, children }: ModalProps) {
  const { t } = useTranslation()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return
    if (open && !dialog.open) {
      opener.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
      opener.current?.focus()
      opener.current = null
    }
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className={styles['dialog']}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Esc: let our state decide, not the browser.
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        // A click on the dark backdrop lands on the dialog element itself.
        if (event.target === event.currentTarget) onClose()
      }}
    >
      {open && (
        <div className={styles['content']}>
          <header className={styles['header']}>
            <h2 id={titleId} className={styles['title']}>
              {title}
            </h2>
            <Button variant="ghost" onClick={onClose}>
              {t('common.close')}
            </Button>
          </header>
          <div className={styles['body']}>{children}</div>
        </div>
      )}
    </dialog>
  )
}
