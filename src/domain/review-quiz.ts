import { countries, type Country } from '../data/countries'
import points from '../data/map-points.json'
import { buildQuiz, type QuizQuestion } from './quiz'
import type { KnowledgeKey } from './knowledge'
import type { MapMode } from './review-queue'
import { flagChoices } from './flag-choices'

export const pointFor = (country: Country) => points[country.code as keyof typeof points]
export const letters = ['A', 'B', 'C', 'D']

function shuffle<T>(items: T[], random: () => number) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

export function locationChoices(country: Country, random = Math.random) {
  const options = [country]
  // Separate the four pins even on a phone showing the entire world.
  for (const other of shuffle([...countries], random)) {
    const [x,y] = pointFor(other)
    if (options.every(item => {
      const [a,b] = pointFor(item)
      return Math.hypot(x-a, y-b) > 148
    })) options.push(other)
    if (options.length === 4) break
  }
  return shuffle(options, random)
}

export function reviewQuiz(country: Country, topic: KnowledgeKey, mode?: MapMode): QuizQuestion & { pins?: Country[] } {
  if (mode === 'locate') {
    const pins = locationChoices(country)
    return {
      knowledgeKey: topic, pins, options: letters, answer: letters[pins.indexOf(country)],
      prompt: country.name + '在地图上的哪个位置？',
    }
  }
  if (mode === 'name') {
    const pool = shuffle(countries.filter(c => c.continent === country.continent && c.id !== country.id), Math.random)
    return {
      knowledgeKey: topic, prompt: '标记处是哪个国家或地区？', answer: country.name,
      options: shuffle([country.name, ...pool.slice(0,3).map(c => c.name)], Math.random),
    }
  }
  const question = buildQuiz(country, topic, countries)
  if (mode === 'capital') question.prompt = '地图标记的国家或地区的首都或行政中心是哪里？'
  if (mode === 'language') question.prompt = '地图标记的国家或地区主要使用什么语言？'
  if (topic === 'flag') question.options = flagChoices(country).map(c => c.name)
  return question
}
