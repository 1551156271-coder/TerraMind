import { expect, it } from 'vitest'
import { countries } from '../data/countries'
import { flagChoices } from './flag-choices'

it('generates four distinct names including the answer for every flag', () => {
  for (const country of countries) {
    const options = flagChoices(country).map(item => item.name)
    expect(options).toHaveLength(4)
    expect(new Set(options).size).toBe(4)
    expect(options).toContain(country.name)
    if (country.code === 'ID') expect(options).not.toContain('摩纳哥')
  }
})
