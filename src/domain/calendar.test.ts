import { afterEach, expect, it } from 'vitest'
import { addDays, closePastDays, expectedFinish } from './calendar'

afterEach(() => localStorage.clear())

it('keeps review and finish dates on local calendar days', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  expect(addDays('2026-03-08', 1)).toBe('2026-03-09')
  expect(expectedFinish('2026-12-31', 5, 5, 5)).toBe('2027年1月1日')
})

it('only closes elapsed real plan days and skips free study', () => {
  localStorage.setItem('terramind-test-date', '2026-01-01')
  expect(closePastDays('2026-12-30', 1, [])).toEqual([])
  expect(closePastDays('2027-01-02', 1, ['2026-12-30'])).toEqual(['2026-12-31', '2027-01-01'])
  expect(closePastDays('2027-01-05', null, [])).toEqual(['2026-12-31', '2027-01-01'])
})
