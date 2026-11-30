import { describe, expect, it } from 'vitest'
import { AbortError, createInstantDirector, isAbortError } from './director'

describe('createInstantDirector', () => {
  it('finishes at once and remembers what was played', async () => {
    const director = createInstantDirector()
    await director.play({ kind: 'wait', ms: 5000 })
    await director.play({ kind: 'coin', first: 'ai' })
    expect(director.played.map((effect) => effect.kind)).toEqual([
      'wait',
      'coin',
    ])
    expect(() => director.cancelAll()).not.toThrow()
  })
})

describe('AbortError', () => {
  it('is recognised by isAbortError and nothing else is', () => {
    expect(isAbortError(new AbortError())).toBe(true)
    expect(isAbortError(new Error('boom'))).toBe(false)
    expect(isAbortError('AbortError')).toBe(false)
  })
})
