import { lazy } from 'react'

/**
 * The gallery, only in development. `import.meta.env.DEV` is replaced by `false` when the
 * app is built for production, so the whole page is dropped from the final bundle.
 */
export const DevGallery = import.meta.env.DEV
  ? lazy(() => import('./Gallery'))
  : null

export function isGalleryRequested(): boolean {
  return import.meta.env.DEV && window.location.hash === '#gallery'
}
