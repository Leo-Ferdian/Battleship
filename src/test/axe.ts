import axe from 'axe-core'

/**
 * Run axe on an element and return the problems as readable lines.
 * Colour contrast is skipped: jsdom has no layout or real styles, so it cannot judge it.
 * Contrast is covered by the numbers in DESIGN_SYSTEM.md and the Lighthouse audit later.
 */
export async function axeViolations(element: Element): Promise<string[]> {
  const results = await axe.run(element, {
    rules: { 'color-contrast': { enabled: false } },
  })
  return results.violations.map(
    (violation) =>
      `${violation.id}: ${violation.help} (${violation.nodes.length} element)`,
  )
}
