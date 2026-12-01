import type { ReactNode } from 'react'
import { StoresContext, type Stores } from './stores'

export function StoresProvider({
  stores,
  children,
}: {
  stores: Stores
  children: ReactNode
}) {
  return <StoresContext value={stores}>{children}</StoresContext>
}
