import { addDays, resetCalendar } from './calendar'
import { database } from './database'

const key = 'terramind-dev-day'
export const earliest = '1900-01-01'
export const latest = '2100-12-31'

export function readSimulation() {
  try {
    const value = sessionStorage.getItem(key)
    return value && value >= earliest && value <= latest && addDays(value, 0) === value ? value : null
  } catch { return null }
}

export function saveSimulation(day: string | null) {
  if (day === null) sessionStorage.removeItem(key)
  else sessionStorage.setItem(key, day)
}

export async function resetLocalProgress(day: string) {
  await database.transaction('rw', database.cardProgress, database.knowledgeProgress, async () => {
    await database.cardProgress.clear()
    await database.knowledgeProgress.clear()
    resetCalendar(day)
  })
}
