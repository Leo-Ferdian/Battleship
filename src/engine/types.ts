/**
 * Domain types for the game engine.
 * Everything here is plain JSON-serializable data (no classes, Maps, or functions),
 * so state can be tested easily and sent over a network later.
 */

export type Side = 'player' | 'ai'

export type Orientation = 'H' | 'V'

export type ShipType =
  'carrier' | 'battleship' | 'cruiser' | 'submarine' | 'destroyer'

/** Zero-based cell position. `row` and `col` are 0..9 on the standard board. */
export interface Coord {
  row: number
  col: number
}

export interface PlacedShip {
  type: ShipType
  length: number
  /** Leftmost cell (horizontal) or topmost cell (vertical). */
  origin: Coord
  orientation: Orientation
}

export type ShotOutcome = 'miss' | 'hit' | 'sunk'

export interface ShotRecord {
  by: Side
  coord: Coord
  outcome: ShotOutcome
  /** Only present when `outcome === 'sunk'`. */
  sunk?: { type: ShipType; cells: Coord[] }
  /** Order of the shot in the game, starting at 1. */
  turn: number
}

export interface Board {
  size: number
  /** The ships owned by this board's player. */
  ships: PlacedShip[]
  /** Shots that landed on this board. */
  incoming: ShotRecord[]
}

export type Phase = 'menu' | 'placement' | 'coinToss' | 'playing' | 'gameOver'

export interface GameState {
  phase: Phase
  boards: Record<Side, Board>
  /** Who may shoot next. */
  turn: Side
  winner: Side | null
  /** Seed used to create the game, for reproducing it. */
  seed: number
}

/** What the computer opponent is allowed to know. It never includes the player's ship positions. */
export interface AiView {
  size: number
  /** Only the computer's own shots. */
  shots: readonly ShotRecord[]
  /** Lengths of the player's ships that are not sunk yet. */
  remainingLengths: readonly number[]
}
