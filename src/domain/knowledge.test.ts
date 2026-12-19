import { describe, expect, it } from 'vitest'
import { createKnowledgeProgress, recordKnowledgeResult } from './knowledge'

describe('knowledge-point scheduling', () => {
  it('schedules only the answered knowledge point for a one-day retry after a miss', () => {
    const capital = createKnowledgeProgress('france', 'capital')
    const result = recordKnowledgeResult(capital, false, '2026-11-11')

    expect(result).toMatchObject({
      id: 'france:capital',
      countryId: 'france',
      knowledgeKey: 'capital',
      reviewLevel: 0,
      incorrectCount: 1,
      nextReviewDate: '2026-11-12',
    })
  })

  it('promotes a correctly recalled point independently of the same country language', () => {
    const capital = recordKnowledgeResult(createKnowledgeProgress('japan', 'capital'), true, '2026-11-11')
    const language = createKnowledgeProgress('japan', 'language')

    expect(capital.reviewLevel).toBe(1)
    expect(language.reviewLevel).toBe(0)
    expect(language.lastReviewedAt).toBeNull()
  })
})

it('counts repeated draws but grants only one promotion and retains a same-day miss', () => {
  const day = '2026-01-01'
  const first = recordKnowledgeResult(createKnowledgeProgress('france', 'region'), true, day)
  const second = recordKnowledgeResult(first, true, day)
  expect(second).toMatchObject({ correctCount: 2, reviewLevel: 1 })
  const miss = recordKnowledgeResult(first, false, day)
  expect(recordKnowledgeResult(miss, true, day)).toMatchObject({
    correctCount: 2, incorrectCount: 1, reviewLevel: 0, nextReviewDate: '2026-01-02',
  })
})
