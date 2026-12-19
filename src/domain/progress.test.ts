import { describe, expect, it } from 'vitest'
import {
  createCardProgress,
  markCardFamiliar,
  recordLearningResult,
  recordReviewResult,
  selectDueReviewCards,
  selectStudyCards,
} from './progress'

describe('learning progression', () => {
  it('marks a familiar country mastered immediately and schedules a later review', () => {
    const result = markCardFamiliar(createCardProgress('france'), '2026-01-01')
    expect(result).toMatchObject({ status: 'review', reviewLevel: 3, consecutiveSuccesses: 3, learningCompletedDate: '2026-01-01', nextReviewDate: '2026-01-15' })
  })
  it('counts introduced cards even after mastery and keeps unfinished cards available', () => {
    const first = recordLearningResult(createCardProgress('france'), true, '2026-11-11')
    const mastered = recordLearningResult(recordLearningResult(first, true, '2026-11-11'), true, '2026-11-11')
    const pending = recordLearningResult(createCardProgress('japan'), false, '2026-11-10')
    const entries = [mastered, pending, createCardProgress('brazil')]
    expect(selectStudyCards(entries, 1, '2026-11-11').map(p => p.countryId)).toEqual(['japan'])
    expect(selectStudyCards(entries, 2, '2026-11-11').map(p => p.countryId)).toEqual(['japan', 'brazil'])
    expect(selectStudyCards(entries, 1, '2026-11-12').map(p => p.countryId)).toEqual(['japan', 'brazil'])
  })
  it('schedules a country only after three learning passes and preserves completion through later reviews', () => {
    const first = recordLearningResult(createCardProgress('france'), true, '2026-10-09')
    const second = recordLearningResult(first, true, '2026-10-09')
    const result = recordLearningResult(second, true, '2026-10-09')
    expect(result.learningCompletedDate).toBe('2026-10-09')
    expect(recordReviewResult(result, true, '2026-10-10').learningCompletedDate).toBe('2026-10-09')

    expect(first).toMatchObject({ status: 'learning', consecutiveSuccesses: 1, nextReviewDate: null })
    expect(second).toMatchObject({ status: 'learning', consecutiveSuccesses: 2, nextReviewDate: null })
    expect(result).toMatchObject({ status: 'review', consecutiveSuccesses: 3, reviewLevel: 0, nextReviewDate: '2026-10-10' })
  })

  it('keeps an unfamiliar learning card in learning and clears its streak', () => {
    const knownOnce = recordLearningResult(createCardProgress('japan'), true, '2026-10-09')
    const result = recordLearningResult(knownOnce, false, '2026-10-09')

    expect(result).toMatchObject({ status: 'learning', consecutiveSuccesses: 0 })
  })
})

describe('review scheduling', () => {
  it('keeps a fuzzy answer at its current level but asks again tomorrow', () => {
    const inReview = { ...createCardProgress('france'), status: 'review' as const, reviewLevel: 3 }
    expect(recordReviewResult(inReview, 'fuzzy', '2026-11-12')).toMatchObject({ reviewLevel: 3, nextReviewDate: '2026-11-13', successfulReviews: 0 })
  })
  it('promotes a successful one-day review to a three-day interval', () => {
    const inReview = {
      ...createCardProgress('brazil'),
      status: 'review' as const,
      reviewLevel: 0,
      nextReviewDate: '2026-10-10',
    }

    const result = recordReviewResult(inReview, true, '2026-10-10')

    expect(result).toMatchObject({ reviewLevel: 1, nextReviewDate: '2026-10-13' })
  })

  it('returns an unfamiliar review card to the one-day interval', () => {
    const inReview = {
      ...createCardProgress('kenya'),
      status: 'review' as const,
      reviewLevel: 3,
      nextReviewDate: '2026-10-10',
    }

    const result = recordReviewResult(inReview, false, '2026-10-10')

    expect(result).toMatchObject({ status: 'review', reviewLevel: 0, nextReviewDate: '2026-10-11' })
  })

  it('includes cards that became due before today', () => {
    const overdue = {
      ...createCardProgress('egypt'),
      status: 'review' as const,
      nextReviewDate: '2026-10-01',
    }

    expect(selectDueReviewCards([overdue], '2026-10-09')).toEqual([overdue])
  })
})
