import { expect, it } from 'vitest'
import { countries } from '../data/countries'
import cues from '../data/flag-cues.json'
import { pointFor, reviewQuiz } from './review-quiz'
import { canQuiz } from './quiz'

it('provides a flag cue and four distinct map choices for each card', () => {
  for (const country of countries) {
    expect(cues[country.code as keyof typeof cues]).toBeTruthy()
    const locate = reviewQuiz(country, 'region', 'locate')
    expect(new Set(locate.pins).size).toBe(4)
    expect(locate.pins![locate.options.indexOf(locate.answer)]).toBe(country)
    expect(pointFor(country).every(Number.isFinite)).toBe(true)
    const name = reviewQuiz(country, 'region', 'name')
    expect(new Set(name.options).size).toBe(4)
    expect(name.options).toContain(country.name)
    if (canQuiz(country, 'capital')) {
      const capital = reviewQuiz(country, 'capital', 'capital')
      expect(capital.prompt).toBe('地图标记处的首都或行政中心是？')
      expect(capital.answer).toBe(country.capital)
      expect(capital.options).toContain(country.capital)
      expect(new Set(capital.options).size).toBe(4)
    }
    if (canQuiz(country, 'language')) {
      const language = reviewQuiz(country, 'language', 'language')
      expect(language.options).toContain(country.language)
      expect(new Set(language.options).size).toBe(4)
    }
  }
})
