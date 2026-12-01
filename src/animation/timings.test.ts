import { describe, expect, it } from 'vitest'
import {
  AI_THINK_MAX_MS,
  AI_THINK_MIN_MS,
  MOTION_MS,
  applyMotionTokens,
} from './timings'

describe('applyMotionTokens', () => {
  it('writes one CSS property per duration, in kebab case', () => {
    const written = new Map<string, string>()
    applyMotionTokens({
      setProperty: (name, value) => void written.set(name, value),
    })
    expect(written.get('--dur-view-switch')).toBe('350ms')
    expect(written.get('--dur-missile')).toBe('650ms')
    expect(written.get('--dur-ai-min')).toBe('600ms')
    expect(written.get('--dur-ai-max')).toBe('1200ms')
    expect(written.size).toBe(Object.keys(MOTION_MS).length)
  })

  it('keeps the AI pause range in one place', () => {
    expect(MOTION_MS.aiMin).toBe(AI_THINK_MIN_MS)
    expect(MOTION_MS.aiMax).toBe(AI_THINK_MAX_MS)
  })
})
