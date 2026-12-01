// @vitest-environment jsdom
import '../../test/setup'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '../../test/axe'
import { renderWithEnv } from '../../test/render'
import { Modal } from './Modal'

function Harness() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>opener</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Hello">
        <p>inside</p>
      </Modal>
    </>
  )
}

describe('Modal', () => {
  it('shows nothing inside while closed', () => {
    renderWithEnv(<Harness />)
    expect(screen.queryByText('inside')).toBeNull()
  })

  it('opens, with the title naming the dialog', async () => {
    renderWithEnv(<Harness />)
    await userEvent.click(screen.getByRole('button', { name: 'opener' }))
    const dialog = screen.getByRole('dialog', { name: 'Hello' })
    expect(dialog).toHaveProperty('open', true)
    expect(screen.getByText('inside')).toBeTruthy()
  })

  it('closes with the Close button and returns focus to the opener', async () => {
    renderWithEnv(<Harness />)
    const opener = screen.getByRole('button', { name: 'opener' })
    await userEvent.click(opener)
    await userEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(screen.queryByText('inside')).toBeNull()
    expect(document.activeElement).toBe(opener)
  })

  it('closes when the browser reports Esc (a cancel event)', async () => {
    renderWithEnv(<Harness />)
    const opener = screen.getByRole('button', { name: 'opener' })
    await userEvent.click(opener)
    const dialog = screen.getByRole('dialog')
    const cancel = new Event('cancel', { cancelable: true })
    fireEvent(dialog, cancel)
    expect(cancel.defaultPrevented).toBe(true) // our state decides, not the browser
    expect(screen.queryByText('inside')).toBeNull()
    expect(document.activeElement).toBe(opener)
  })

  it('closes when the dark backdrop is clicked, but not when the content is', async () => {
    renderWithEnv(<Harness />)
    await userEvent.click(screen.getByRole('button', { name: 'opener' }))
    await userEvent.click(screen.getByText('inside'))
    expect(screen.getByText('inside')).toBeTruthy()
    fireEvent.click(screen.getByRole('dialog'))
    expect(screen.queryByText('inside')).toBeNull()
  })

  it('has no accessibility problems axe can find', async () => {
    const { container } = renderWithEnv(<Harness />)
    await userEvent.click(screen.getByRole('button', { name: 'opener' }))
    expect(await axeViolations(container)).toEqual([])
  })
})
