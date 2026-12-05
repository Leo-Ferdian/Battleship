import { createContext, useContext } from 'react'
import type { AnimationDirector } from '../animation/director'
import type { EffectsFeed } from '../animation/visualDirector'
import type { SoundPlayer } from '../audio/player'
import type { TurnController } from '../store/turnController'

export interface Controller {
  controller: TurnController
  director: AnimationDirector
  /** What is playing on the boards right now, for the effects layer to draw. */
  effects: EffectsFeed
  /** Sounds and vibration that are not tied to a board effect (the result jingle). */
  sound: SoundPlayer
}

export const ControllerContext = createContext<Controller | null>(null)

export function useController(): Controller {
  const value = useContext(ControllerContext)
  if (value === null)
    throw new Error('useController must be used inside <ControllerProvider>')
  return value
}
