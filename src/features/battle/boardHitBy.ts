import type { Side } from '../../engine'

/** Whose board an effect lands on: the one belonging to the side that did not fire. */
export function boardHitBy(by: Side): Side {
  return by === 'player' ? 'ai' : 'player'
}
