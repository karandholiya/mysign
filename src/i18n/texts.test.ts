import { expect, it } from 'vitest'
import { en } from './en'
import { fr } from './fr'
import { howManySigns } from './howManySigns'

/** All texts, each with its path: { "talk.status.loading": "…" }. */
function flatten(texts: object, path = ''): Record<string, string> {
  return Object.assign(
    {},
    ...Object.entries(texts).map(([name, value]) =>
      typeof value === 'string' ? { [path + name]: value } : flatten(value, `${path}${name}.`),
    ),
  )
}
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).toSorted()

it('has the same texts and placeholders in both languages', () => {
  const [english, french] = [flatten(en), flatten(fr)]
  expect(Object.keys(french)).toEqual(Object.keys(english))
  for (const [name, text] of Object.entries(english)) {
    expect({ name, has: placeholders(french[name]!) }).toEqual({ name, has: placeholders(text) })
  }
})

it('counts one sign and many signs', () => {
  expect([howManySigns(en, 1), howManySigns(en, 250)]).toEqual(['1 sign', '250 signs'])
  expect([howManySigns(fr, 1), howManySigns(fr, 250)]).toEqual(['1 signe', '250 signes'])
})
