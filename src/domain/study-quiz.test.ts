import { expect, it, vi } from 'vitest'
import { countries } from '../data/countries'
import { studyFormat, studyQuiz } from './study-quiz'
import { createCardProgress, recordLearningResult } from './progress'

const france = countries.find(c => c.id === 'france')!

it('allocates all 100 percentage points at each learning stage', () => {
  const counts = (points: number) => {
    const totals: Record<string, number> = {}
    for (let i = 0; i < 100; i++) {
      const kind = studyFormat(france, points, () => (i + .5) / 100)
      totals[kind] = (totals[kind] ?? 0) + 1
    }
    return totals
  }
  expect(counts(0)).toEqual({ self: 50, flag: 30, reverse: 20 })
  expect(counts(1)).toEqual({ flag: 60, reverse: 40 })
  expect(counts(2)).toEqual({ locate: 25, name: 20, capital: 25, language: 15, region: 10, population: 5 })
})

it('retreats one stage on a miss without going below zero', () => {
  for (const points of [0, 1, 2]) {
    const old = { ...createCardProgress('france'), consecutiveSuccesses: points }
    expect(recordLearningResult(old, false, '2026-01-01').consecutiveSuccesses).toBe([0, 0, 1][points])
  }
})

it('offers four distinct flags with one matching country', () => {
  const random = vi.spyOn(Math, 'random')
  try {
    for (const country of countries) {
      random.mockReturnValueOnce(.9)
      const question = studyQuiz(country, 1)!
      expect(question.flags?.length).toBe(4)
      expect(new Set(question.options).size).toBe(4)
      expect(question.options).toContain(country.id)
      expect(question.answer).toBe(country.id)
    }
  } finally { random.mockRestore() }
})

it('skips unavailable capital data and still draws map questions', () => {
  const country = { ...france, capital: '未设首都' }
  expect(studyFormat(country, 2, () => .55)).toBe('name')
})

it('avoids repeat flag formats across stages and uses the oldest only after exhaustion', () => {
  expect(studyFormat(france, 1, () => 0, ['flag'])).toBe('reverse')
  expect(studyFormat(france, 1, () => .99, ['reverse'])).toBe('flag')
  expect(studyFormat(france, 0, () => .9, ['reverse','flag'])).toBe('self')
  expect(studyFormat(france, 1, () => 0, ['reverse','flag'])).toBe('reverse')
  expect(studyFormat(france, 2, () => 0, ['locate'])).toBe('name')
})
