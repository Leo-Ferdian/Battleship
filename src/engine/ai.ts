import { allCoords, coordKey, isInBounds, neighbors } from './coords'
import { pick, type Rng } from './rng'
import type { AiView, Coord } from './types'

/**
 * Chooses the computer's next shot. It is a plain function of what the computer
 * is allowed to see, so it holds no state and is easy to test.
 */
export type ShotStrategy = (view: AiView, rng: Rng) => Coord

const DIRECTIONS: readonly Coord[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
]

/** The two ways a ship can lie, each as a pair of opposite directions. */
const AXES: readonly (readonly [Coord, Coord])[] = [
  [DIRECTIONS[2]!, DIRECTIONS[3]!],
  [DIRECTIONS[0]!, DIRECTIONS[1]!],
]

/** Hits that belong to a ship that is not sunk yet. */
function unresolvedHits(view: AiView): Coord[] {
  const sunkKeys = new Set(
    view.shots.flatMap((shot) => shot.sunk?.cells ?? []).map(coordKey),
  )
  return view.shots
    .filter(
      (shot) => shot.outcome === 'hit' && !sunkKeys.has(coordKey(shot.coord)),
    )
    .map((shot) => shot.coord)
}

/** Keep the cells that are on the board and not shot yet, without duplicates. */
function openCells(
  cells: readonly Coord[],
  shotKeys: Set<string>,
  size: number,
): Coord[] {
  const unique = new Map<string, Coord>()
  for (const cell of cells) {
    const key = coordKey(cell)
    if (isInBounds(cell, size) && !shotKeys.has(key)) unique.set(key, cell)
  }
  return [...unique.values()]
}

/**
 * When two or more hits sit side by side, the ship runs along that line.
 * Returns the cells just past each end of such a line.
 */
function lineEnds(hits: readonly Coord[]): Coord[] {
  const hitKeys = new Set(hits.map(coordKey))
  const ends: Coord[] = []
  for (const hit of hits) {
    for (const { row, col } of DIRECTIONS) {
      let next: Coord = { row: hit.row + row, col: hit.col + col }
      if (!hitKeys.has(coordKey(next))) continue
      while (hitKeys.has(coordKey(next))) {
        next = { row: next.row + row, col: next.col + col }
      }
      ends.push(next)
    }
  }
  return ends
}

/** How many free (unshot, on-board) cells run on from `from` in one direction. */
function freeRun(
  from: Coord,
  step: Coord,
  shotKeys: Set<string>,
  size: number,
): number {
  let count = 0
  let next: Coord = { row: from.row + step.row, col: from.col + step.col }
  while (isInBounds(next, size) && !shotKeys.has(coordKey(next))) {
    count++
    next = { row: next.row + step.row, col: next.col + step.col }
  }
  return count
}

/** Could a ship of `length` cells cover this cell, lying horizontally or vertically? */
function canFitShip(
  cell: Coord,
  length: number,
  shotKeys: Set<string>,
  size: number,
): boolean {
  return AXES.some(([forward, backward]) => {
    const run =
      1 +
      freeRun(cell, forward, shotKeys, size) +
      freeRun(cell, backward, shotKeys, size)
    return run >= length
  })
}

/**
 * Hunt/target strategy.
 * - Target: after a hit, follow the line of hits, otherwise try the neighbors of the hit.
 * - Hunt: otherwise shoot at random among cells where the smallest remaining ship still
 *   fits, preferring a checkerboard pattern (every ship is at least two cells long, so it
 *   must cross a checkerboard cell).
 */
export const huntTargetStrategy: ShotStrategy = (view, rng) => {
  const shotKeys = new Set(view.shots.map((shot) => coordKey(shot.coord)))
  const hits = unresolvedHits(view)

  const onLine = openCells(lineEnds(hits), shotKeys, view.size)
  if (onLine.length > 0) return pick(rng, onLine)

  const adjacent = openCells(
    hits.flatMap((hit) => neighbors(hit, view.size)),
    shotKeys,
    view.size,
  )
  if (adjacent.length > 0) return pick(rng, adjacent)

  const open = openCells(allCoords(view.size), shotKeys, view.size)
  const smallest = Math.min(...view.remainingLengths)
  const fitting = open.filter((cell) =>
    canFitShip(cell, smallest, shotKeys, view.size),
  )
  const candidates = fitting.length > 0 ? fitting : open
  const checkerboard = candidates.filter(
    (cell) => (cell.row + cell.col) % 2 === 0,
  )
  const pool = checkerboard.length > 0 ? checkerboard : candidates
  if (pool.length === 0) throw new Error('No cells left to shoot at')
  return pick(rng, pool)
}
