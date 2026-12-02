/** WCAG 2 contrast between two #rrggbb colours: 1 (none) to 21 (black on white). */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05)
}

function luminance(hex: string): number {
  const match = /^#([0-9a-f]{6})$/i.exec(hex)
  if (match === null) throw new Error(`Not a #rrggbb colour: ${hex}`)
  const value = parseInt(match[1] ?? '', 16)
  const [r, g, b] = [value >> 16, (value >> 8) & 255, value & 255].map(
    (channel) => {
      const c = channel / 255
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    },
  )
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0)
}

/** Read the `--color-*: #rrggbb` tokens out of the stylesheet text. */
export function readColorTokens(css: string): Record<string, string> {
  const tokens: Record<string, string> = {}
  for (const match of css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6})\b/gi)) {
    tokens[match[1] ?? ''] = match[2] ?? ''
  }
  return tokens
}
