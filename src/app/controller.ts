import { createContext, useContext } from 'react'
import type { AnimationDirector } from '../animation/director'
import type { TurnController } from '../store/turnController'

export interface Controller {
  controller: TurnController
  director: AnimationDirector
}

export const ControllerContext = createContext<Controller | null>(null)

export function useController(): Controller {
  const value = useContext(ControllerContext)
  if (value === null)
    throw new Error('useController must be used inside <ControllerProvider>')
  return value
}
