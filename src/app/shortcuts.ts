/**
 * Keyboard shortcuts in one place. Keys are compared in lowercase.
 * `Tab` is deliberately not a shortcut: taking it over would break moving through the page
 * with the keyboard.
 */
export const SHORTCUTS = {
  toggleView: ['v'],
  fire: ['enter'],
  cancelTarget: ['escape'],
  rotate: ['r'],
} as const

export type ShortcutName = keyof typeof SHORTCUTS

/** Does this key event match the named shortcut? */
export function matchesShortcut(
  event: { key: string },
  name: ShortcutName,
): boolean {
  const key = event.key.toLowerCase()
  return (SHORTCUTS[name] as readonly string[]).includes(key)
}
