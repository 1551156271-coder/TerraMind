import { describe, expect, it } from 'vitest'
import {
  createCardProgress,
  recordLearningResult,
  recordReviewResult,
  selectDueReviewCards,
} from './progress'

describe('learning progression', () => {
  it('moves a card into one-day review after two successive remembered outcomes', () => {
    const first = recordLearningResult(createCardProgress('france'), true, '2026-10-09')
    const result = recordLearningResult(first, true, '2026-10-09')

    expect(result).toMatchObject({ status: 'review', reviewLevel: 0, nextReviewDate: '2026-10-10' })
  })

  it('keeps an unfamiliar learning card in learning and clears its streak', () => {
    const knownOnce = recordLearningResult(createCardProgress('japan'), true, '2026-10-09')
    const result = recordLearningResult(knownOnce, false, '2026-10-09')

    expect(result).toMatchObject({ status: 'learning', consecutiveSuccesses: 0 })
  })
})

describe('review scheduling', () => {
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
