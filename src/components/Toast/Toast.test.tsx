// @vitest-environment jsdom
import '../../test/setup'
import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Toast } from './Toast'

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('shows its message politely and dismisses itself after 2 seconds', () => {
    const onDismiss = vi.fn()
    render(<Toast message="Armada diacak" onDismiss={onDismiss} />)
    expect(screen.getByRole('status').textContent).toBe('Armada diacak')
    act(() => void vi.advanceTimersByTime(1999))
    expect(onDismiss).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(1))
    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('honours a custom duration and a warning tone', () => {
    const onDismiss = vi.fn()
    render(
      <Toast
        message="Hati-hati"
        tone="warning"
        durationMs={500}
        onDismiss={onDismiss}
      />,
    )
    expect(screen.getByRole('status').className).toContain('warning')
    act(() => void vi.advanceTimersByTime(500))
    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('does not fire after it is removed', () => {
    const onDismiss = vi.fn()
    const { unmount } = render(<Toast message="x" onDismiss={onDismiss} />)
    unmount()
    act(() => void vi.advanceTimersByTime(5000))
    expect(onDismiss).not.toHaveBeenCalled()
  })
})
