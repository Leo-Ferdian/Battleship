import type { ReactNode } from 'react'
import { ControllerContext, type Controller } from './controller'

export function ControllerProvider({
  value,
  children,
}: {
  value: Controller
  children: ReactNode
}) {
  return <ControllerContext value={value}>{children}</ControllerContext>
}
