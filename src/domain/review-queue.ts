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

export type ReviewFocus = KnowledgeKey | 'locate' | 'name'

// Self-check and flag choice test the same recognition. A map clue doesn't change the answer being tested.
function focusOf({ topic, mapMode }: Pick<Format, 'topic' | 'mapMode'>): ReviewFocus {
  return mapMode === 'locate' || mapMode === 'name' ? mapMode : topic
}

export function drawQuestion(country: Country, random = Math.random, round = 1, used: ReviewFocus[] = []): ReviewQuestion {
  const available = formats.filter(format =>
    (!format.selfCheck || round === 1) && !used.includes(focusOf(format)) && canQuiz(country, format.topic))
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
  const used = new Map(due.map(card => [card.countryId,
    card.reviewSession?.day === day ? [...(card.reviewSession.used ?? [])] : []]))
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
      const history = used.get(card.countryId)!
      const question = drawQuestion(byId.get(card.countryId)!, random, round, history)
      history.push(focusOf(question))
      queue.push({ ...question, round })
    }
  }
  return queue
}

export function recordRound(card: CardProgress, answer: ReviewAnswer, day: string, round: number, question?: ReviewQuestion): CardProgress {
  const prior = card.reviewSession?.day === day ? card.reviewSession : undefined
  if ((prior?.answered ?? 0) + 1 !== round) throw new Error('Review round out of sequence')
  const missed = !!prior?.missed || answer === false
  const peeked = !!prior?.peeked || answer === 'peek'
  if (round < ROUNDS) {
    const used = [...(prior?.used ?? [])]
    if (question) used.push(focusOf(question))
    return { ...card, lastStudiedDate: day, reviewSession: { day, answered: round, missed, peeked, used } }
  }
  const result = recordReviewResult(card, missed ? false : peeked ? 'fuzzy' : true, day)
  delete result.reviewSession
  return result
}
