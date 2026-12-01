// @vitest-environment jsdom
import '../../test/setup'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('is a plain button that does not submit forms by accident', () => {
    render(<Button>Go</Button>)
    expect(screen.getByRole('button', { name: 'Go' })).toHaveProperty(
      'type',
      'button',
    )
  })

  it('calls onClick', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Go</Button>)
    await userEvent.click(screen.getByRole('button', { name: 'Go' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('works for every variant and is never disabled by itself', () => {
    for (const variant of [
      'primary',
      'secondary',
      'danger',
      'ghost',
    ] as const) {
      const { unmount } = render(<Button variant={variant}>{variant}</Button>)
      expect(screen.getByRole('button', { name: variant })).toHaveProperty(
        'disabled',
        false,
      )
      unmount()
    }
  })

  it('accepts an extra class name', () => {
    render(<Button className="extra">Go</Button>)
    expect(screen.getByRole('button', { name: 'Go' }).className).toContain(
      'extra',
    )
  })
})
