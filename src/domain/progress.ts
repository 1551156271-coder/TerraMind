export const REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60] as const

export type CardStatus = 'new' | 'learning' | 'review'

export interface CardProgress {
  reviewSession?: { day: string; answered: number; missed: boolean; peeked: boolean }
  countryId: string
  status: CardStatus
  consecutiveSuccesses: number
  reviewLevel: number
  nextReviewDate: string | null
  successfulReviews: number
  lastStudiedDate: string | null
  introducedDate?: string
  learningCompletedDate?: string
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
  progress = { ...progress, introducedDate: progress.introducedDate ?? (progress.status === 'new' ? today : progress.lastStudiedDate ?? today) }
  if (!remembered) {
    return { ...progress, status: 'learning', consecutiveSuccesses: 0, lastStudiedDate: today }
  }

  const consecutiveSuccesses = progress.consecutiveSuccesses + 1
  if (consecutiveSuccesses < 3) {
    return { ...progress, status: 'learning', consecutiveSuccesses, lastStudiedDate: today }
  }

  return {
    ...progress,
    status: 'review',
    consecutiveSuccesses,
    learningCompletedDate: today,
    reviewLevel: 0,
    nextReviewDate: addDays(today, REVIEW_INTERVALS[0]),
    lastStudiedDate: today,
  }
}

export const markCardFamiliar = (progress: CardProgress, today: string): CardProgress => ({
  ...progress,
  status: 'review',
  consecutiveSuccesses: 3,
  reviewLevel: 3,
  introducedDate: progress.introducedDate ?? (progress.status === 'new' ? today : progress.lastStudiedDate ?? today),
  learningCompletedDate: today,
  nextReviewDate: addDays(today, REVIEW_INTERVALS[3]),
  lastStudiedDate: today,
})

export const recordReviewResult = (
  progress: CardProgress,
  remembered: boolean | 'fuzzy',
  today: string,
): CardProgress => {
  const reviewLevel = remembered === 'fuzzy' ? progress.reviewLevel : remembered
    ? Math.min(progress.reviewLevel + 1, REVIEW_INTERVALS.length - 1)
    : 0

  return {
    ...progress,
    status: 'review',
    reviewLevel,
    nextReviewDate: addDays(today, remembered === 'fuzzy' ? 1 : REVIEW_INTERVALS[reviewLevel]),
    successfulReviews: remembered === true ? progress.successfulReviews + 1 : progress.successfulReviews,
    lastStudiedDate: today,
  }
}

export const isDue = (progress: CardProgress, today: string): boolean =>
  progress.status === 'review' && progress.nextReviewDate !== null && progress.nextReviewDate <= today

export const selectDueReviewCards = (progresses: CardProgress[], today: string): CardProgress[] =>
  progresses.filter((progress) => isDue(progress, today))

export const selectStudyCards = (progresses: CardProgress[], limit: number | null = 5, today = localDate()): CardProgress[] => {
  const introduced = progresses.filter((p) => (p.introducedDate ?? p.lastStudiedDate) === today && p.status !== 'new').length
  return [
    ...progresses.filter((p) => p.status === 'learning'),
    ...progresses.filter((p) => p.status === 'new').slice(0, limit === null ? undefined : Math.max(0, limit - introduced)),
  ]
}

export const localDate = (date = new Date()): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export const summarizeProgress = (progresses: CardProgress[], today: string): ProgressSummary => ({
  dueCount: selectDueReviewCards(progresses, today).length,
  learnedCount: progresses.filter((progress) => progress.status !== 'new').length,
  masteredCount: progresses.filter((progress) => progress.reviewLevel >= 3).length,
})
