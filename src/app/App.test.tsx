// @vitest-environment jsdom
import '../test/setup'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '../test/axe'
import { createTestEnv, memoryStorage, renderWithEnv } from '../test/render'
import { SETTINGS_STORAGE_KEY } from '../store/settingsStore'
import { App } from './App'

describe('App: menu', () => {
  it('shows the menu with one main button', () => {
    renderWithEnv(<App />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'BATTLESHIP' }),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Mulai game' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Cara bermain' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pengaturan' })).toBeTruthy()
  })

  it('has no accessibility problems axe can find', async () => {
    const { container } = renderWithEnv(<App />)
    expect(await axeViolations(container)).toEqual([])
  })

  it('starts a new game on the placement screen and can go back to the menu', async () => {
    const { game } = renderWithEnv(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Mulai game' }))
    expect(game.getState().game.phase).toBe('placement')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Penempatan armada' }),
    ).toBeTruthy()
    await userEvent.click(
      screen.getByRole('button', { name: 'Kembali ke menu' }),
    )
    expect(game.getState().game.phase).toBe('menu')
    expect(screen.getByRole('button', { name: 'Mulai game' })).toBeTruthy()
  })
})

describe('App: language', () => {
  it('changes every text at once and updates <html lang>', async () => {
    renderWithEnv(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'EN' }))
    expect(
      await screen.findByRole('button', { name: 'Start game' }),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'How to play' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Mulai game' })).toBeNull()
    expect(document.documentElement.lang).toBe('en')
  })

  it('is remembered after a reload', async () => {
    const storage = memoryStorage()
    const first = renderWithEnv(<App />, createTestEnv({ storage }))
    await userEvent.click(screen.getByRole('button', { name: 'EN' }))
    expect(storage.data.has(SETTINGS_STORAGE_KEY)).toBe(true)
    first.unmount()

    // A "reload": brand-new stores and i18n, same storage.
    renderWithEnv(<App />, createTestEnv({ storage, language: 'id' }))
    expect(
      await screen.findByRole('button', { name: 'Start game' }),
    ).toBeTruthy()
  })
})

describe('App: modals', () => {
  it('opens How to play, closes with Esc, and returns focus to its button', async () => {
    renderWithEnv(<App />)
    const trigger = screen.getByRole('button', { name: 'Cara bermain' })
    await userEvent.click(trigger)
    const dialog = screen.getByRole('dialog', { name: 'Cara bermain' })
    expect(dialog).toHaveProperty('open', true)
    expect(screen.getByText(/Tenggelamkan seluruh kapal komputer/)).toBeTruthy()

    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    expect(screen.queryByText(/Tenggelamkan seluruh kapal komputer/)).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  it('explains the three markers without relying on colour', async () => {
    renderWithEnv(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Cara bermain' }))
    expect(screen.getByText(/Titik: tembakan meleset/)).toBeTruthy()
    expect(screen.getByText(/Tanda X: tembakan kena/)).toBeTruthy()
    expect(screen.getByText(/Kotak penuh/)).toBeTruthy()
  })

  it('How to play has no accessibility problems axe can find', async () => {
    const { container } = renderWithEnv(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Cara bermain' }))
    expect(await axeViolations(container)).toEqual([])
  })

  it('Settings changes the stored settings', async () => {
    const { settings } = renderWithEnv(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Pengaturan' }))

    const autoSwitch = screen.getByRole('checkbox', {
      name: /Beralih otomatis ke Dek/,
    })
    expect(autoSwitch).toHaveProperty('checked', true)
    await userEvent.click(autoSwitch)
    expect(settings.getState().autoSwitchToDeck).toBe(false)

    await userEvent.click(screen.getByRole('radio', { name: 'Aktif' }))
    expect(settings.getState().reducedMotion).toBe('on')
    expect(document.documentElement.dataset['reducedMotion']).toBe('true')
  })

  it('Settings starts on "Ikuti sistem" and has no accessibility problems axe can find', async () => {
    const { container } = renderWithEnv(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Pengaturan' }))
    expect(screen.getByRole('radio', { name: 'Ikuti sistem' })).toHaveProperty(
      'checked',
      true,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
