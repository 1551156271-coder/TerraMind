export const TEST_START_DATE = '2026-01-01'
const DATE_KEY = 'terramind-test-date'
const ACTIVITY_KEY = 'terramind-activity-dates'
const MISSED_KEY = 'terramind-missed-plan-dates'

export function nextDate(day: string): string {
  const date = new Date(`${day}T12:00:00`)
  date.setDate(date.getDate() + 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function loadTestDate(): string {
  try {
    const saved = localStorage.getItem(DATE_KEY)
    return saved && /^\d{4}-\d{2}-\d{2}$/.test(saved) && !Number.isNaN(new Date(`${saved}T12:00:00`).getTime()) ? saved : TEST_START_DATE
  } catch { return TEST_START_DATE }
}

export function saveTestDate(day: string): void {
  try { localStorage.setItem(DATE_KEY, day) } catch { /* Keep the current session usable. */ }
}

export function loadActivityDates(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(ACTIVITY_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((day): day is string => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)) : []
  } catch { return [] }
}

export function saveActivityDates(dates: string[]): void {
  try { localStorage.setItem(ACTIVITY_KEY, JSON.stringify(dates)) } catch { /* Keep the current session usable. */ }
}

export function clearActivityDates(): void {
  try { localStorage.removeItem(ACTIVITY_KEY) } catch { /* Keep the current session usable. */ }
}

export function loadMissedDates(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(MISSED_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((date): date is string => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) : []
  } catch { return [] }
}

export function saveMissedDates(dates: string[]): void {
  try { localStorage.setItem(MISSED_KEY, JSON.stringify(dates)) } catch { /* Keep the current session usable. */ }
}

export function clearMissedDates(): void {
  try { localStorage.removeItem(MISSED_KEY) } catch { /* Keep the current session usable. */ }
}

export function expectedFinish(day: string, remaining: number, completedToday: number, limit: number) {
  if (remaining <= 0) return null
  const todayLeft = Math.max(0, limit - completedToday)
  const extraDays = Math.ceil(Math.max(0, remaining - todayLeft) / limit)
  const finish = new Date(`${day}T12:00:00`)
  finish.setDate(finish.getDate() + extraDays)
  return finish.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
}
