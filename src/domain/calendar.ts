const LAST_DAY_KEY = 'terramind-last-local-day'
const ACTIVITY_KEY = 'terramind-activity-dates'
const MISSED_KEY = 'terramind-missed-plan-dates'

export const localDate = (date = new Date()): string =>
  [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-')

export function addDays(day: string, count: number) {
  const date = new Date(day + 'T12:00:00')
  date.setDate(date.getDate() + count)
  return localDate(date)
}

export function resetCalendar(day: string) {
  localStorage.removeItem(ACTIVITY_KEY)
  localStorage.removeItem(MISSED_KEY)
  localStorage.setItem(LAST_DAY_KEY, day)
}

// Only track missed plans after the first real-calendar visit.
export function closePastDays(day: string, limit: number | null, completions: (string | undefined)[]) {
  const missed = new Set(loadMissedDates())
  const previous = localStorage.getItem(LAST_DAY_KEY)
  if (previous && previous < day && /^\d{4}-\d{2}-\d{2}$/.test(previous) && addDays(previous, 0) === previous && limit !== null) {
    const counts = new Map<string, number>()
    for (const date of completions) if (date) counts.set(date, (counts.get(date) ?? 0) + 1)
    for (let date = previous; date < day; date = addDays(date, 1)) {
      if ((counts.get(date) ?? 0) < limit) missed.add(date)
      else missed.delete(date)
    }
    localStorage.setItem(MISSED_KEY, JSON.stringify([...missed]))
  }
  localStorage.setItem(LAST_DAY_KEY, day)
  return [...missed]
}

export function loadActivityDates(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(ACTIVITY_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((day): day is string => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)) : []
  } catch { return [] }
}

export function saveActivityDates(dates: string[]): boolean {
  try { localStorage.setItem(ACTIVITY_KEY, JSON.stringify(dates)); return true } catch { return false }
}

export function loadMissedDates(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(MISSED_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((date): date is string => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) : []
  } catch { return [] }
}

export function expectedFinish(day: string, remaining: number, completedToday: number, limit: number) {
  if (remaining <= 0) return null
  const todayLeft = Math.max(0, limit - completedToday)
  const extraDays = Math.ceil(Math.max(0, remaining - todayLeft) / limit)
  const finish = new Date(`${day}T12:00:00`)
  finish.setDate(finish.getDate() + extraDays)
  return finish.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
}
