// @vitest-environment jsdom
import '../../test/setup'
import { act, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithEnv } from '../../test/render'
import { Verdict } from './Verdict'

/** What has been typed so far (the invisible full word does not count). */
function typedText(container: HTMLElement): string {
  return container.querySelector('[class*="typed"]')?.textContent?.trim() ?? ''
}

describe('Verdict', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('types the verdict out, then shows the answer, and hides from screen readers', async () => {
    const { container } = renderWithEnv(<Verdict won />)
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe(
      'true',
    )
    expect(container.firstElementChild?.getAttribute('data-result')).toBe('win')
    expect(typedText(container)).toBe('')
    await act(() => vi.advanceTimersByTimeAsync(800 + 4 * 85))
    expect(typedText(container)).toBe('MISI')
    await act(() => vi.advanceTimersByTimeAsync(2000))
    expect(typedText(container)).toBe('MISI SELESAI')
    expect(screen.getByText('Seluruh armada lawan tenggelam')).toBeTruthy()
  })

  it('says it was a loss when it was', async () => {
    const { container } = renderWithEnv(<Verdict won={false} />)
    await act(() => vi.advanceTimersByTimeAsync(3000))
    expect(typedText(container)).toBe('MISI GAGAL')
    expect(screen.getByText('Seluruh armada Anda tenggelam')).toBeTruthy()
  })
})
