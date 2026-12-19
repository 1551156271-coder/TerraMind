import neighbors from '../data/flag-neighbors.json'
import { countries, type Country } from '../data/countries'

const byCode = new Map(countries.map(country => [country.code, country]))
const twins = [['ID', 'MC'], ['RO', 'TD']]

export function flagChoices(country: Country, random = Math.random) {
  const ranked = neighbors[country.code as keyof typeof neighbors]
  const pool = ranked.filter(code => !twins.some(pair => pair.includes(country.code) && pair.includes(code)))
  // Keep the closest distinguishable match, vary the other two.
  const choices = [country, byCode.get(pool[0])!]
  const remaining = pool.slice(1, 6)
  while (choices.length < 4) {
    const [code] = remaining.splice(Math.floor(random() * remaining.length), 1)
    choices.push(byCode.get(code)!)
  }
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[choices[i], choices[j]] = [choices[j], choices[i]]
  }
  return choices
}
