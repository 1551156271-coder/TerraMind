import type { Country } from '../data/countries'
import type { KnowledgeKey, ReviewAnswer } from './knowledge'
import { recordReviewResult, selectDueReviewCards, type CardProgress } from './progress'
import { canQuiz } from './quiz'

export type MapMode = 'locate' | 'name' | 'language' | 'capital'

interface Format {
  topic: KnowledgeKey
  weight: number
  selfCheck?: boolean
  mapMode?: MapMode
}

const formats: Format[] = [
  { topic: 'flag', weight: 15 },
  { topic: 'flag', weight: 10, selfCheck: true },
  { topic: 'capital', weight: 10 },
  { topic: 'language', weight: 10 },
  { topic: 'population', weight: 5 },
  { topic: 'region', weight: 5 },
  { topic: 'region', weight: 18, mapMode: 'locate' },
  { topic: 'region', weight: 18, mapMode: 'name' },
  { topic: 'language', weight: 4.5, mapMode: 'language' },
  { topic: 'capital', weight: 4.5, mapMode: 'capital' },
]

export function drawQuestion(country: Country, random = Math.random): ReviewQuestion {
  const available = formats.filter(format => canQuiz(country, format.topic))
  let roll = random() * available.reduce((sum, format) => sum + format.weight, 0)
  for (const { weight, topic, selfCheck = false, mapMode } of available) {
    roll -= weight
    if (roll < 0) return { countryId: country.id, topic, selfCheck, mapMode }
  }
  throw new Error('No available review format')
}

export interface ReviewQuestion {
  mapMode?: MapMode
  countryId: string
  topic: KnowledgeKey
  selfCheck: boolean
}

export const ROUNDS = 3
export type ScheduledQuestion = ReviewQuestion & { round: number }

export function buildReviewQueue(cards: CardProgress[], byId: ReadonlyMap<string, Country>, day: string, random = Math.random) {
  const due = selectDueReviewCards(cards, day).filter(card => byId.has(card.countryId))
  const queue: ScheduledQuestion[] = []
  for (let round = 1; round <= ROUNDS; round++) {
    const group = due.filter(card => card.reviewSession?.day !== day || card.reviewSession.answered < round)
    for (let i = group.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[group[i], group[j]] = [group[j], group[i]]
    }
    // Prefer overdue and weaker cards, retaining random order among ties.
    group.sort((a, b) => a.nextReviewDate!.localeCompare(b.nextReviewDate!) || a.reviewLevel - b.reviewLevel)
    if (group.length > 1 && group[0].countryId === queue.at(-1)?.countryId) {
      group.push(group.shift()!)
    }
    for (const card of group) {
      queue.push({ ...drawQuestion(byId.get(card.countryId)!, random), round })
    }
  }
  return queue
}

export function recordRound(card: CardProgress, answer: ReviewAnswer, day: string, round: number): CardProgress {
  const prior = card.reviewSession?.day === day ? card.reviewSession : undefined
  if ((prior?.answered ?? 0) + 1 !== round) throw new Error('Review round out of sequence')
  const missed = !!prior?.missed || answer === false
  const peeked = !!prior?.peeked || answer === 'peek'
  if (round < ROUNDS) {
    return { ...card, lastStudiedDate: day, reviewSession: { day, answered: round, missed, peeked } }
  }
  const result = recordReviewResult(card, missed ? false : peeked ? 'fuzzy' : true, day)
  delete result.reviewSession
  return result
}
