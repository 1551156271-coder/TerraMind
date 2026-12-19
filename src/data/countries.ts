import sourceCountries from './country-source.json'
import capitalNamesZh from './capital-names-zh.json'

export interface Country {
  id: string
  code: string
  name: string
  officialName: string
  flagUrl: string
  flagEmoji?: string
  capital: string
  language: string
  continent: string
  region: string
  population: string
  location: string
  sourceUrl: string
  sourceDate: string
}

const capitals: Record<string, string> = capitalNamesZh
const cards = sourceCountries.map(entry => ({
  ...entry,
  capital: capitals[entry.code],
  flagUrl: `https://flagcdn.com/w320/${entry.code.toLowerCase()}.png`,
}))

// Preserve the original learning sequence and all saved progress IDs.
export const countries: Country[] = [
  ...cards.filter(card => !card.id.startsWith('iso-')),
  ...cards.filter(card => card.id.startsWith('iso-')).sort((a, b) => a.name.localeCompare(b.name, 'zh-CN')),
]
