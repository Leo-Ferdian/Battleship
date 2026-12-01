// @vitest-environment jsdom
import '../../test/setup'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ConsolePanel } from './ConsolePanel'

describe('ConsolePanel', () => {
  it('is a region named by its title and shows its content', () => {
    render(
      <ConsolePanel title="Log">
        <p>isi</p>
      </ConsolePanel>,
    )
    const region = screen.getByRole('region', { name: 'Log' })
    expect(region.textContent).toContain('isi')
  })
})
