import { describe, expect, it } from 'vitest'
import en from './locales/en.json'
import id from './locales/id.json'
import { createI18n, detectLanguage } from './index'

type Tree = { [key: string]: string | Tree }

/** Flatten nested keys: { a: { b: "x" } } becomes { "a.b": "x" }. */
function flatten(tree: Tree, prefix = ''): Record<string, string> {
  const flat: Record<string, string> = {}
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix === '' ? key : `${prefix}.${key}`
    if (typeof value === 'string') flat[path] = value
    else Object.assign(flat, flatten(value, path))
  }
  return flat
}

const flatId = flatten(id)
const flatEn = flatten(en)

/** The {{names}} a string expects. */
function placeholders(text: string): string[] {
  return [...text.matchAll(/{{\s*(\w+)\s*}}/g)]
    .map((match) => match[1] ?? '')
    .sort()
}

describe('translations', () => {
  it('have exactly the same keys in both languages', () => {
    expect(Object.keys(flatEn).sort()).toEqual(Object.keys(flatId).sort())
  })

  it('have no empty values', () => {
    for (const [key, value] of [
      ...Object.entries(flatId),
      ...Object.entries(flatEn),
    ]) {
      expect(value.trim(), `"${key}" is empty`).not.toBe('')
    }
  })

  it('use the same {{placeholders}} in both languages', () => {
    for (const [key, value] of Object.entries(flatId)) {
      expect(placeholders(flatEn[key] ?? ''), `"${key}"`).toEqual(
        placeholders(value),
      )
    }
  })

  it('name all five ships in both languages', () => {
    for (const ship of [
      'carrier',
      'battleship',
      'cruiser',
      'submarine',
      'destroyer',
    ]) {
      expect(flatId[`ships.${ship}`]).toBeTruthy()
      expect(flatEn[`ships.${ship}`]).toBeTruthy()
    }
  })
})

describe('createI18n', () => {
  it('translates into the chosen language and can switch', async () => {
    const i18n = createI18n('id')
    expect(i18n.t('menu.start')).toBe('Mulai game')
    await i18n.changeLanguage('en')
    expect(i18n.t('menu.start')).toBe('Start game')
  })
})

describe('detectLanguage', () => {
  it('picks Indonesian for Indonesian browsers and English otherwise', () => {
    expect(detectLanguage('id')).toBe('id')
    expect(detectLanguage('id-ID')).toBe('id')
    expect(detectLanguage('en-US')).toBe('en')
    expect(detectLanguage('fr')).toBe('en')
    expect(detectLanguage(undefined)).toBe('en')
  })
})
