import { describe, expect, it } from 'vitest'
import { countries } from '../data/countries'
import { buildQuiz, canQuiz } from './quiz'

describe('quiz builder', () => {
  it('builds a capital question with one correct answer and three unique choices', () => {
    const question = buildQuiz(countries[0], 'capital', countries, () => 0)

    expect(question.answer).toBe(countries[0].capital)
    expect(question.options).toHaveLength(4)
    expect(new Set(question.options).size).toBe(4)
    expect(question.options).toContain(countries[0].capital)
  })
})

it('offers four distinct geographical choices for every country', () => {
  for (const country of countries) {
    const question = buildQuiz(country, 'region', countries)
    expect(new Set(question.options).size).toBe(4)
    expect(question.options).toContain(country.region)
  }
})

it('quizzes the supplementary language and capital facts', () => {
  for (const [code, key, answer] of [['HN', 'language', '西班牙语'], ['MC', 'capital', '摩纳哥城']] as const) {
    const country = countries.find(card => card.code === code)!
    expect(canQuiz(country, key)).toBe(true)
    expect(buildQuiz(country, key, countries).answer).toBe(answer)
  }
  for (const card of countries) {
    for (const key of ['capital', 'language'] as const) {
      if (canQuiz(card, key)) expect(buildQuiz(card, key, countries).options).not.toContain('外交部概况未列明')
    }
  }
})
