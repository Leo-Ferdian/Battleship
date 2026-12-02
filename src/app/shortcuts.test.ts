import { describe, expect, it } from 'vitest'
import { SHORTCUTS, matchesShortcut } from './shortcuts'

describe('matchesShortcut', () => {
  it('ignores letter case', () => {
    expect(matchesShortcut({ key: 'V' }, 'toggleView')).toBe(true)
    expect(matchesShortcut({ key: 'v' }, 'toggleView')).toBe(true)
    expect(matchesShortcut({ key: 'R' }, 'rotate')).toBe(true)
  })

  it('knows named keys', () => {
    expect(matchesShortcut({ key: 'Tab' }, 'toggleView')).toBe(false)
    expect(matchesShortcut({ key: 'Enter' }, 'fire')).toBe(true)
    expect(matchesShortcut({ key: 'Escape' }, 'cancelTarget')).toBe(true)
  })

  it('rejects other keys', () => {
    expect(matchesShortcut({ key: 'x' }, 'toggleView')).toBe(false)
    expect(matchesShortcut({ key: 'Enter' }, 'rotate')).toBe(false)
  })

  it('lists every shortcut in lowercase', () => {
    for (const keys of Object.values(SHORTCUTS)) {
      for (const key of keys) expect(key).toBe(key.toLowerCase())
    }
  })
})
