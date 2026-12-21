import type { Country } from '../data/countries'
import { flagChoices } from './flag-choices'
import { canQuiz, type QuizQuestion } from './quiz'
import { reviewQuiz } from './review-quiz'

const finalFormats = [
  { kind: 'locate', weight: 25 },
  { kind: 'name', weight: 20 },
  { kind: 'capital', weight: 25 },
  { kind: 'language', weight: 15 },
  { kind: 'region', weight: 10 },
  { kind: 'population', weight: 5 },
] as const

export type StudyFormat = 'self' | 'flag' | 'reverse' | typeof finalFormats[number]['kind']

const flagFormats = [
  { kind: 'self', weight: 50 },
  { kind: 'flag', weight: 30 },
  { kind: 'reverse', weight: 20 },
] as const

export function studyFormat(country: Country, points: number, random = Math.random, history: StudyFormat[] = []): StudyFormat {
  const pool = points < 2
    ? flagFormats.filter(item => points === 0 || item.kind !== 'self')
    : finalFormats.filter(({ kind }) => kind === 'locate' || kind === 'name' || canQuiz(country, kind))
  const available = pool.filter(item => !history.includes(item.kind))
  // Repeated misses and peeks can exhaust a stage. Reuse the oldest eligible format first.
  if (!available.length) return history.find(kind => pool.some(item => item.kind === kind))!
  let remaining = random() * available.reduce((sum, item) => sum + item.weight, 0)
  for (const { kind, weight } of available) {
    remaining -= weight
    if (remaining < 0) return kind
  }
  throw new Error('Invalid study draw')
}

type StudyQuestion = QuizQuestion & {
  kind: StudyFormat
  pins?: Country[]
  flags?: Country[]
  mapMode?: 'locate' | 'name'
}

export function studyQuiz(country: Country, points: number, history?: StudyFormat[]): StudyQuestion | null {
  const kind = studyFormat(country, points, Math.random, history)
  if (kind === 'self') return null
  if (kind === 'reverse') {
    const flags = flagChoices(country)
    return { kind, knowledgeKey: 'flag', prompt: '哪一面是' + country.name + '的国旗？',
      flags, answer: country.id, options: flags.map(item => item.id) }
  }
  if (kind === 'locate' || kind === 'name') {
    return { kind, ...reviewQuiz(country, 'region', kind), mapMode: kind }
  }
  return { kind, ...reviewQuiz(country, kind) }
}
