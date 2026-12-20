import type { Country } from '../data/countries'
import type { KnowledgeKey } from './knowledge'

export interface QuizQuestion {
  knowledgeKey: KnowledgeKey
  prompt: string
  answer: string
  options: string[]
}

export const quizLabels: Record<KnowledgeKey, string> = { flag: '国旗', capital: '首都', language: '语言', population: '人口量级', region: '地理位置' }
const answerFor = (country: Country, key: KnowledgeKey) => key === 'flag' ? country.name : country[key]
const unavailableAnswers = new Set(['外交部概况未列明', '未设首都', '未设官方语言', '暂无可靠数据'])
export const canQuiz = (country: Country, key: KnowledgeKey) => !unavailableAnswers.has(answerFor(country, key))

const similarFlags = [['ID', 'MC'], ['RO', 'TD']]

export const buildQuiz = (
  country: Country,
  knowledgeKey: QuizQuestion['knowledgeKey'],
  allCountries: Country[],
  random: () => number = Math.random,
): QuizQuestion => {
  const answer = answerFor(country, knowledgeKey)
  const pool = allCountries
    .filter((candidate) => candidate.id !== country.id && canQuiz(candidate, knowledgeKey))
    .filter((candidate) => knowledgeKey !== 'flag' || !similarFlags.some((group) => group.includes(country.code) && group.includes(candidate.code)))
    .filter(candidate => knowledgeKey !== 'capital' || !['PS', 'IL'].includes(country.code) || !['PS', 'IL'].includes(candidate.code))
    .map((candidate) => answerFor(candidate, knowledgeKey))
    .filter((option, index, values) => option !== answer && values.indexOf(option) === index)
  const alternatives = pool
    .sort(() => random() - 0.5)
    .slice(0, 3)
  const options = [answer, ...alternatives].sort(() => random() - 0.5)
  const prompts: Record<KnowledgeKey, string> = {
    flag: '这面国旗属于哪个国家或地区？',
    capital: country.capital.includes('（') || country.capital.includes('行政中心')
      ? `${country.name}的首都或行政中心是哪里？`
      : `${country.name}的首都是哪里？`,
    language: `${country.name}主要使用什么语言？`,
    region: `${country.name}位于哪里？`,
    population: `${country.name}约有多少人口？`,
  }
  return {
    knowledgeKey,
    prompt: prompts[knowledgeKey],
    answer,
    options,
  }
}

