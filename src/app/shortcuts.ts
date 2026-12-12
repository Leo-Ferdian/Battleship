/**
 * Keyboard shortcuts in one place. Keys are compared in lowercase.
 * On the battle screen `Tab` switches the view (UX_FLOW section 8). Shift+Tab and the arrow
 * keys still move focus, and `V` does the same as `Tab`.
 */
export const SHORTCUTS = {
  toggleView: ['v', 'tab'],
  fire: ['enter'],
  cancelTarget: ['escape'],
  rotate: ['r'],
  skip: [' '],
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
