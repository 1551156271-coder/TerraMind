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

it('orders overdue countries first and interleaves three distinct rounds', () => {
  const inputs = cards.map(card => card.countryId === 'japan' ? { ...card, nextReviewDate: '2025-12-30' } : card)
  const queue = buildReviewQueue(inputs, byId, day, () => 0.97)
  expect(queue).toHaveLength(9)
  expect(queue[0].countryId).toBe('japan')
  for (const round of [1, 2, 3]) {
    expect(new Set(queue.filter(q => q.round === round).map(q => q.countryId)).size).toBe(3)
  }
  expect(queue.every((q, i) => q.countryId !== queue[i-1]?.countryId)).toBe(true)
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
  expect(queue.every(q => !q.selfCheck || q.round === 1)).toBe(true)
})

it('starts three fresh rounds after a long absence even after an unfinished day', () => {
  const partial = recordRound(cards[0], false, day, 1)
  const later = '2028-02-29'
  const queue = buildReviewQueue([partial], byId, later)
  expect(queue.map(q => q.round)).toEqual([1,2,3])
  const done = queue.reduce((card,q) => recordRound(card,true,later,q.round),partial)
  expect(done).toMatchObject({ successfulReviews: 1, nextReviewDate: '2028-03-03' })
})

it('resets after repeated misses and rejects skipped rounds', () => {
  let card: ReturnType<typeof recordRound> = { ...cards[0], reviewLevel: 5 }
  for (const [date,next] of [['2026-12-31','2027-01-01'],['2027-01-01','2027-01-02']]) {
    for (const round of [1,2,3]) card = recordRound(card,false,date,round)
    expect(card).toMatchObject({reviewLevel: 0, successfulReviews: 0, nextReviewDate: next})
  }
  expect(() => recordRound(card,true,'2027-01-02',2)).toThrow()
})

it('schedules an ungraded round tomorrow without changing mastery', () => {
  const first = recordRound({ ...cards[0], reviewLevel: 3 }, true, day, 1)
  const peek = recordRound(first, 'peek', day, 2)
  expect(recordRound(peek, true, day, 3)).toMatchObject({
    reviewLevel: 3, successfulReviews: 0, nextReviewDate: '2026-01-02',
  })
})

it('excludes repeated targets per country even after resuming with identical draws', () => {
  const first = buildReviewQueue(cards, byId, day, () => .2)
  expect(first.filter(q => q.round === 1).every(q => q.selfCheck)).toBe(true)
  for (const card of cards) {
    const questions = first.filter(q => q.countryId === card.countryId)
    const saved = recordRound(card, 'peek', day, 1, questions[0])
    const resumed = buildReviewQueue([saved], byId, day, () => .97)
    expect(resumed.map(q => q.mapMode)).toEqual(['capital', 'language'])
    const again = recordRound(saved, false, day, 2, resumed[0])
    const [last] = buildReviewQueue([again], byId, day, () => 0)
    expect(last.topic).toBe('language')
    expect(last.selfCheck).toBe(false)
    expect(buildReviewQueue([again], byId, '2026-01-02', () => .2)[0].selfCheck).toBe(true)
  }
})

it('never draws self-check after the first round for any country', () => {
  for (const country of countries) {
    const queue = buildReviewQueue([{ ...cards[0], countryId: country.id }], byId, day, () => 0)
    expect(queue.slice(1).every(q => !q.selfCheck)).toBe(true)
    expect(new Set(queue.map(q => ['locate','name'].includes(q.mapMode ?? '') ? q.mapMode : q.topic)).size).toBe(3)
  }
})
