import { describe, expect, it } from 'vitest'
import { contrastRatio, readColorTokens } from './contrast'

// Vitest hands CSS imports back empty, so read the file with Node. The app's tsconfig has
// no Node types on purpose, hence the cast.
interface NodeFs {
  readFileSync(path: URL, encoding: 'utf8'): string
}
// @ts-expect-error -- no Node types in this project
const fs = (await import('node:fs')) as NodeFs
const tokens = readColorTokens(
  fs.readFileSync(new URL('./tokens.css', import.meta.url), 'utf8'),
)
const color = (name: string): string => {
  const value = tokens[name]
  if (value === undefined) throw new Error(`Missing token --color-${name}`)
  return value
}

const BACKGROUNDS = ['bg-base', 'bg-panel', 'bg-raised']

describe('contrast of the colour tokens (WCAG 2.2 AA)', () => {
  it('knows the extremes', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0)
    expect(contrastRatio('#777777', '#777777')).toBe(1)
  })

  it('has the tokens it needs', () => {
    expect(Object.keys(tokens).length).toBeGreaterThan(10)
  })

  describe.each(BACKGROUNDS)('on --color-%s', (background) => {
    it.each([
      'text-primary',
      'text-secondary',
      'text-muted',
      'accent',
      'danger',
      'warning',
      'flash',
    ])('text colour %s reaches 4.5:1', (name) => {
      expect(
        contrastRatio(color(name), color(background)),
      ).toBeGreaterThanOrEqual(4.5)
    })

    it.each(['line-strong', 'focus', 'accent', 'danger'])(
      'control and focus colour %s reaches 3:1',
      (name) => {
        expect(
          contrastRatio(color(name), color(background)),
        ).toBeGreaterThanOrEqual(3)
      },
    )
  })

  it('keeps button text readable on its fill', () => {
    expect(
      contrastRatio(color('on-accent'), color('accent')),
    ).toBeGreaterThanOrEqual(4.5)
    expect(
      contrastRatio(color('on-danger'), color('danger')),
    ).toBeGreaterThanOrEqual(4.5)
  })
})
