/**
 * How a sunk ship stays on the board, as in the approved prototype: dimmed, tipped over a
 * little and smaller. The sinking animation ends on exactly this look.
 */
export const SUNK_OPACITY = 0.3
export const SUNK_TILT_DEG = -8
export const SUNK_SHRINK = 0.14
export const SUNK_SCALE = 1 - SUNK_SHRINK

/** Tip and shrink around the middle of a ship `length` cells long, in its own flat frame. */
export function sunkTransform(length: number, cell: number): string {
  const x = (length * cell) / 2
  const y = cell / 2
  return `translate(${x} ${y}) rotate(${SUNK_TILT_DEG}) scale(${SUNK_SCALE}) translate(${-x} ${-y})`
}
