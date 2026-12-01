import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Tests that import this file get a clean page after each test...
afterEach(cleanup)

// ...and a stand-in for <dialog>.showModal()/close(), which jsdom does not implement.
// The real focus trap and Esc handling are checked in a real browser (Playwright, later).
if (typeof HTMLDialogElement !== 'undefined') {
  const proto = HTMLDialogElement.prototype
  if (typeof proto.showModal !== 'function') {
    proto.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '')
    }
  }
  if (typeof proto.close !== 'function') {
    proto.close = function close(this: HTMLDialogElement) {
      this.removeAttribute('open')
    }
  }
}
