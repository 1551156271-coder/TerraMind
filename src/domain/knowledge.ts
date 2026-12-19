export const LEGACY_KNOWLEDGE_KEYS = ['flag', 'capital', 'language'] as const
export const KNOWLEDGE_KEYS = [...LEGACY_KNOWLEDGE_KEYS, 'population', 'region'] as const
export type KnowledgeKey = (typeof KNOWLEDGE_KEYS)[number]
export type KnowledgeStatus = 'new' | 'learning' | 'review'

export type ReviewAnswer = boolean | 'peek'

export interface KnowledgeProgress {
  peeked?: boolean
  id: string
  countryId: string
  knowledgeKey: KnowledgeKey
  status: KnowledgeStatus
  reviewLevel: number
  correctCount: number
  incorrectCount: number
  firstStudiedAt: string | null
  lastReviewedAt: string | null
  nextReviewDate: string | null
}

export const REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60] as const

const addDays = (date: string, days: number) => {
  const value = new Date(`${date}T12:00:00`)
  value.setDate(value.getDate() + days)
  return value.toISOString().slice(0, 10)
}

export const createKnowledgeProgress = (countryId: string, knowledgeKey: KnowledgeKey): KnowledgeProgress => ({
  id: `${countryId}:${knowledgeKey}`,
  countryId,
  knowledgeKey,
  status: 'new',
  reviewLevel: 0,
  correctCount: 0,
  incorrectCount: 0,
  firstStudiedAt: null,
  lastReviewedAt: null,
  nextReviewDate: null,
})

export const recordKnowledgeResult = (
  progress: KnowledgeProgress,
  correct: ReviewAnswer,
  date: string,
): KnowledgeProgress => {
  // Count repeated attempts, but only advance once per day. A miss wins over later hits.
  if (progress.lastReviewedAt === date && correct !== false) {
    return {
      ...progress,
      correctCount: progress.correctCount + Number(correct === true),
      peeked: progress.peeked || correct === 'peek',
      nextReviewDate: correct === 'peek' ? addDays(date, 1) : progress.nextReviewDate,
    }
  }
  const reviewLevel = correct === 'peek' ? progress.reviewLevel : correct ? Math.min(progress.reviewLevel + 1, REVIEW_INTERVALS.length - 1) : 0
  return {
    ...progress,
    status: 'review',
    reviewLevel,
    peeked: correct === 'peek',
    correctCount: progress.correctCount + Number(correct === true),
    incorrectCount: progress.incorrectCount + Number(correct === false),
    firstStudiedAt: progress.firstStudiedAt ?? date,
    lastReviewedAt: date,
    nextReviewDate: addDays(date, REVIEW_INTERVALS[correct === 'peek' ? 0 : reviewLevel]),
  }
}

export const isKnowledgeDue = (progress: KnowledgeProgress, date: string) =>
  progress.status === 'review' && progress.nextReviewDate !== null && progress.nextReviewDate <= date

export const isCountryMastered = (records: KnowledgeProgress[], keys: readonly KnowledgeKey[] = KNOWLEDGE_KEYS) =>
  keys.length > 0 && keys.every((key) => records.some((record) => record.knowledgeKey === key && record.reviewLevel >= 3 && !record.peeked))
