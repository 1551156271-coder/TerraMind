export const REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60] as const

export type CardStatus = 'new' | 'learning' | 'review'

export interface CardProgress {
  countryId: string
  status: CardStatus
  consecutiveSuccesses: number
  reviewLevel: number
  nextReviewDate: string | null
  successfulReviews: number
  lastStudiedDate: string | null
}

export interface ProgressSummary {
  dueCount: number
  learnedCount: number
  masteredCount: number
}

const addDays = (date: string, days: number): string => {
  const next = new Date(`${date}T12:00:00`)
  next.setDate(next.getDate() + days)
  return next.toISOString().slice(0, 10)
}

export const createCardProgress = (countryId: string): CardProgress => ({
  countryId,
  status: 'new',
  consecutiveSuccesses: 0,
  reviewLevel: 0,
  nextReviewDate: null,
  successfulReviews: 0,
  lastStudiedDate: null,
})

export const recordLearningResult = (
  progress: CardProgress,
  remembered: boolean,
  today: string,
): CardProgress => {
  if (!remembered) {
    return { ...progress, status: 'learning', consecutiveSuccesses: 0, lastStudiedDate: today }
  }

  const consecutiveSuccesses = progress.consecutiveSuccesses + 1
  if (consecutiveSuccesses < 2) {
    return { ...progress, status: 'learning', consecutiveSuccesses, lastStudiedDate: today }
  }

  return {
    ...progress,
    status: 'review',
    consecutiveSuccesses,
    reviewLevel: 0,
    nextReviewDate: addDays(today, REVIEW_INTERVALS[0]),
    lastStudiedDate: today,
  }
}

export const recordReviewResult = (
  progress: CardProgress,
  remembered: boolean,
  today: string,
): CardProgress => {
  const reviewLevel = remembered
    ? Math.min(progress.reviewLevel + 1, REVIEW_INTERVALS.length - 1)
    : 0

  return {
    ...progress,
    status: 'review',
    reviewLevel,
    nextReviewDate: addDays(today, REVIEW_INTERVALS[reviewLevel]),
    successfulReviews: remembered ? progress.successfulReviews + 1 : progress.successfulReviews,
    lastStudiedDate: today,
  }
}

export const isDue = (progress: CardProgress, today: string): boolean =>
  progress.status === 'review' && progress.nextReviewDate !== null && progress.nextReviewDate <= today

export const selectDueReviewCards = (progresses: CardProgress[], today: string): CardProgress[] =>
  progresses.filter((progress) => isDue(progress, today))

export const selectStudyCards = (progresses: CardProgress[], limit = 5): CardProgress[] =>
  progresses.filter((progress) => progress.status === 'new' || progress.status === 'learning').slice(0, limit)

export const summarizeProgress = (progresses: CardProgress[], today: string): ProgressSummary => ({
  dueCount: selectDueReviewCards(progresses, today).length,
  learnedCount: progresses.filter((progress) => progress.status !== 'new').length,
  masteredCount: progresses.filter((progress) => progress.reviewLevel >= 3).length,
})
