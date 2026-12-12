import type { TurnSpeed } from '../store/settingsStore'

/** How much of its normal length each effect and pause keeps at each speed. */
export const SPEED_FACTOR: Readonly<Record<TurnSpeed, number>> = {
  normal: 1,
  fast: 0.5,
}
