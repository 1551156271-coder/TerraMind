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
      expect(capital.prompt).toBe('地图标记的国家或地区的首都或行政中心是哪里？')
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

it('asks about the country directly without quoting its name or mentioning cards', () => {
  const france = countries.find(c => c.id === 'france')!
  expect(reviewQuiz(france, 'language').prompt).toBe('法国主要使用什么语言？')
  expect(reviewQuiz(france, 'population').prompt).toBe('法国约有多少人口？')
  expect(reviewQuiz(france, 'region').prompt).toBe('法国位于哪里？')
  expect(reviewQuiz(france, 'region', 'locate').prompt).toBe('法国在地图上的哪个位置？')
  expect(reviewQuiz(france, 'language', 'language').prompt).not.toMatch(/法国|卡片/)
})
