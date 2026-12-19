import { expect, it } from 'vitest'
import { countries } from '../data/countries'
import { createCardProgress } from './progress'
import { buildReviewQueue, recordRound, drawQuestion } from './review-queue'

const france = countries.find(country => country.id === 'france')!

it('uses the specified probabilities across 200 half-percentage intervals', () => {
  const counts: Record<string, number> = {}
  for (let i = 0; i < 200; i++) {
    const q = drawQuestion(france, () => (i + 0.5) / 200)
    const key = q.selfCheck ? 'self' : q.mapMode ? 'map-' + q.mapMode : q.topic
    counts[key] = (counts[key] ?? 0) + 1
    if (q.selfCheck) expect(q.topic).toBe('flag')
    if (q.mapMode === 'capital' || q.mapMode === 'language') expect(q.topic).toBe(q.mapMode)
  }
  expect(counts).toEqual({
    flag: 30, self: 20, capital: 20, language: 20, population: 10, region: 10,
    'map-locate': 36, 'map-name': 36, 'map-language': 9, 'map-capital': 9,
  })
})

it('redistributes unavailable question weights without drawing missing answers', () => {
  const card = { ...france, capital: '未设首都', language: '未设官方语言' }
  for (let i = 0; i < 100; i++) {
    expect(['flag', 'population', 'region']).toContain(drawQuestion(card, () => i / 100).topic)
  }
})

const day = '2026-01-01'
const byId = new Map(countries.map(country => [country.id, country]))
const cards = ['france', 'japan', 'brazil'].map(countryId => ({
  ...createCardProgress(countryId), status: 'review' as const, nextReviewDate: day,
}))

it('orders overdue countries first and interleaves three independently drawn rounds', () => {
  const inputs = cards.map(card => card.countryId === 'japan' ? { ...card, nextReviewDate: '2025-12-30' } : card)
  const queue = buildReviewQueue(inputs, byId, day, () => 0.97)
  expect(queue).toHaveLength(9)
  expect(queue[0].countryId).toBe('japan')
  for (const round of [1, 2, 3]) {
    expect(new Set(queue.filter(q => q.round === round).map(q => q.countryId)).size).toBe(3)
  }
  expect(queue.every((q, i) => q.mapMode === 'capital' && q.countryId !== queue[i-1]?.countryId)).toBe(true)
})

it('resumes only unfinished rounds and applies a miss once across the whole session', () => {
  const first = recordRound(cards[0], false, day, 1)
  const second = recordRound(first, true, day, 2)
  expect(buildReviewQueue([second], byId, day).map(q => q.round)).toEqual([3])
  const last = recordRound(second, true, day, 3)
  expect(last.nextReviewDate).toBe('2026-01-02')
  expect(buildReviewQueue([last], byId, day)).toHaveLength(0)
  expect(buildReviewQueue([last], byId, '2026-01-02')).toHaveLength(3)
})

it('avoids a boundary repeat even when shuffling reverses two countries', () => {
  const rolls = [0, 0.2, 0.1, 0.9, 0.3, 0.4, 0, 0.5, 0.6]
  const queue = buildReviewQueue(cards.slice(0, 2), byId, day, () => rolls.shift()!)
  expect(queue.map(q => q.countryId)).toEqual(['japan', 'france', 'japan', 'france', 'japan', 'france'])
  expect(queue.map(q => q.topic)).toEqual(['flag', 'flag', 'capital', 'language', 'region', 'region'])
})
