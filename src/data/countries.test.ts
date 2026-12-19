import { expect, it } from 'vitest'
import { countries } from './countries'
import sourceCountries from './country-source.json'
import includedCountryCodes from './included-country-codes.json'
import capitalNamesZh from './capital-names-zh.json'

it('includes the MFA directory and China without duplicate codes or IDs', () => {
  expect(countries).toHaveLength(197)
  expect(sourceCountries).toHaveLength(197)
  expect(new Set(countries.map((country) => country.code))).toEqual(new Set(includedCountryCodes))
  expect(new Set(countries.map((country) => country.id)).size).toBe(197)
  expect(countries.slice(0, 5).map((country) => country.id)).toEqual(['france', 'japan', 'brazil', 'kenya', 'egypt'])
  expect(countries.find((country) => country.code === 'FR')?.name).toBe('法国')
  expect(countries.map((country) => country.code)).toContain('PS')
  expect(countries.map((country) => country.code)).toContain('VA')
  expect(countries.map((country) => country.code)).not.toContain('XK')
  expect(countries.map((country) => country.code)).not.toContain('HK')
})

it('provides safe display values for every country', () => {
  for (const country of countries) {
    expect(country.name).toBeTruthy()
    expect(country.officialName).toBeTruthy()
    expect(country.capital).toBeTruthy()
    expect(country.language).toBeTruthy()
    expect(country.region).toBeTruthy()
    expect(country.population).toBeTruthy()
    expect(country.location).toBeTruthy()
  }
})

it('uses Chinese for every country field shown on cards and in quizzes', () => {
  expect(Object.keys(capitalNamesZh)).toHaveLength(197)
  for (const entry of sourceCountries) {
    expect(capitalNamesZh).toHaveProperty(entry.code)
  }
  for (const country of countries) {
    for (const field of ['name', 'officialName', 'capital', 'language', 'region', 'population', 'location'] as const) {
      expect(country[field], `${country.code}.${field}`).not.toMatch(/[A-Za-z]/)
    }
  }
})

it('keeps all introductions distinct and rejects coordinates and untranslated language codes', () => {
  expect(new Set(countries.map(card => card.location)).size).toBe(197)
  for (const card of countries) {
    expect(card.location).not.toMatch(/坐标|经度|纬度|°|待核实/)
    expect(card.language).not.toMatch(/发育|[a-z]|未设/i)
    expect(card.population).toMatch(/[0-9]/)
    expect(new URL(card.sourceUrl).hostname).toBe('www.mfa.gov.cn')
    expect(card.continent).toMatch(/^(亚洲|欧洲|北美洲|南美洲|非洲|大洋洲)$/)
  }
})

it('checks corrected names, languages, capitals and introductions', () => {
  const byCode = Object.fromEntries(countries.map(card => [card.code, card]))
  expect(byCode.CK.capital).toBe('阿瓦鲁阿')
  expect(byCode.NU.capital).toBe('阿洛菲')
  expect(byCode.CN.capital).toBe('北京')
  expect(byCode.BI.language).toBe('基隆迪语、法语')
  expect(byCode.BB.continent).toBe('北美洲')
  expect(byCode.BB.region).toBe('北美洲·小安的列斯群岛东端')
  expect(byCode.AL.region).toBe('东南欧·巴尔干半岛西部')
  expect(byCode.KE.region).toBe('东非·赤道沿线')
  expect(byCode.JP.region).toBe('东亚·太平洋西岸')
  expect(byCode.AL.location).toContain('山鹰之国')
  expect(byCode.ID.location).toBe('蜡染织物传承传统技艺。')
  expect(byCode.GQ.capital).toBe('拉帕斯')
  expect(byCode.NR.capital).toContain('不设首都')
  expect(byCode.ZA.capital).toContain('开普敦')
  expect(byCode.ZA.language).toContain('十二种')
  expect(byCode.KP.officialName).toBe('朝鲜民主主义人民共和国')
})

it('uses exactly the six directory groups and preserves China separately', () => {
  const totals: Record<string, number> = {}
  for (const { continent, code } of countries) {
    if (code !== 'CN') totals[continent] = (totals[continent] ?? 0) + 1
  }
  expect(totals).toEqual({ 亚洲: 46, 非洲: 54, 欧洲: 45, 北美洲: 23, 南美洲: 12, 大洋洲: 16 })
  expect(new Set(countries.map(card => card.sourceUrl)).size).toBe(197)
})

it('keeps population dates separate from headcounts and profile dates', () => {
  for (const card of countries) {
    const year = card.population.match(/（(\d{4})年/)?.[1]
    if (year && card.code !== 'CN') {
      expect(Number(year), card.code).toBeLessThanOrEqual(Number(card.sourceDate.slice(0, 4)))
    }
  }
  const values = Object.fromEntries(countries.map(card => [card.code, card.population]))
  expect(values.KZ).toBe('2062万（2026年9月）')
  expect(values.MW).toBe('2073万（2025年）')
  expect(values.ZM).toBe('2057万（2023年）')
})

it('provides a specific geographic clue alongside each introduction', () => {
  expect(new Set(countries.map(card => card.region)).size).toBe(197)
  for (const card of countries) {
    expect(card.region).toMatch(/^[^·]+·[^·]+$/)
    expect(card.region).not.toBe(card.location)
    expect(card.region).not.toMatch(/坐标|°|待核实/)
  }
})
