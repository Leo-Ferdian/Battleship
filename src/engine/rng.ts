/**
 * Randomness for the engine.
 *
 * The engine must not call `Math.random` (it is not reproducible), so every function that needs
 * randomness takes an `Rng`. Tests use a fixed seed; the app creates the seed from outside the
 * engine (for example from the current time) and passes it to `createSeededRng`.
 */

export interface Rng {
  /** A float in the range [0, 1). */
  next(): number
}

/** Small, fast seeded generator (mulberry32). The same seed always gives the same sequence. */
export function createSeededRng(seed: number): Rng {
  let state = seed >>> 0
  return {
    next() {
      state = (state + 0x6d2b79f5) >>> 0
      let t = state
      t = Math.imul(t ^ (t >>> 15), t | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    },
  }
}

/** A random integer from 0 up to, but not including, `maxExclusive`. */
export function randomInt(rng: Rng, maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new RangeError(
      `maxExclusive must be a positive integer, got ${maxExclusive}`,
    )
  }
  return Math.floor(rng.next() * maxExclusive)
}

/** A random element of a non-empty list. */
export function pick<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) {
    throw new RangeError('Cannot pick from an empty list')
  }
  // The index is always valid here; the cast only satisfies noUncheckedIndexedAccess.
  return items[randomInt(rng, items.length)] as T
}

/** A shuffled copy of the list (Fisher-Yates). The input is not modified. */
export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1)
    const a = result[i] as T
    const b = result[j] as T
    result[i] = b
    result[j] = a
  }
  return result
}
