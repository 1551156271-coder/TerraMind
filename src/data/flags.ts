import type { Country } from './countries'

export const localFlag = (country: Country) =>
  `${import.meta.env.BASE_URL}flags/${country.code.toLowerCase()}.png`
