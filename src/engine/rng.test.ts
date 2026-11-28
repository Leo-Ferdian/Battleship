import { describe, expect, it } from 'vitest'
import { createSeededRng, pick, randomInt, shuffle } from './rng'

function take(count: number, seed: number): number[] {
  const rng = createSeededRng(seed)
  return Array.from({ length: count }, () => rng.next())
}

describe('createSeededRng', () => {
  it('gives the same sequence for the same seed', () => {
    expect(take(20, 42)).toEqual(take(20, 42))
  })

  it('gives different sequences for different seeds', () => {
    expect(take(20, 1)).not.toEqual(take(20, 2))
  })

  it('always returns values in [0, 1)', () => {
    for (const value of take(1000, 7)) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })
})

describe('randomInt', () => {
  it('stays within range and reaches every value', () => {
    const rng = createSeededRng(3)
    const seen = new Set<number>()
    for (let i = 0; i < 500; i++) {
      const value = randomInt(rng, 5)
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(5)
      seen.add(value)
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4])
  })

  it('rejects invalid limits', () => {
    const rng = createSeededRng(1)
    expect(() => randomInt(rng, 0)).toThrow(RangeError)
    expect(() => randomInt(rng, -3)).toThrow(RangeError)
    expect(() => randomInt(rng, 2.5)).toThrow(RangeError)
  })
})

describe('pick', () => {
  it('returns an element of the list', () => {
    const rng = createSeededRng(9)
    const items = ['a', 'b', 'c']
    for (let i = 0; i < 50; i++) {
      expect(items).toContain(pick(rng, items))
    }
  })

  it('throws on an empty list', () => {
    expect(() => pick(createSeededRng(1), [])).toThrow(RangeError)
  })
})

describe('shuffle', () => {
  it('returns a permutation without changing the input', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8]
    const copy = [...input]
    const result = shuffle(createSeededRng(11), input)
    expect(input).toEqual(copy)
    expect([...result].sort((a, b) => a - b)).toEqual(copy)
  })

  it('is deterministic for a given seed', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8]
    expect(shuffle(createSeededRng(5), input)).toEqual(
      shuffle(createSeededRng(5), input),
    )
  })

  it('handles empty and single-item lists', () => {
    expect(shuffle(createSeededRng(1), [])).toEqual([])
    expect(shuffle(createSeededRng(1), ['x'])).toEqual(['x'])
  })
})
