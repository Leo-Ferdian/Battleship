import type { ButtonHTMLAttributes } from 'react'
import { cx } from '../cx'
import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
}

/**
 * One main (primary) button per screen. Buttons are never switched off: when an action is
 * not possible, the button stays active and the game explains why in the log.
 */
export function Button({
  variant = 'secondary',
  type = 'button',
  className,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(styles['button'], styles[variant], className)}
      {...rest}
    />
  )
}
