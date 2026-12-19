import type { CardProgress } from './progress'

const STORAGE_KEY = 'terramind-progress-v1'

export const loadDailyLimit = (): number | null => {
  try {
    if (window.localStorage.getItem('terramind-daily-limit') === 'free') return null
    const value = Number(window.localStorage.getItem('terramind-daily-limit'))
    return Number.isInteger(value) && value >= 1 && value <= 100 ? value : 5
  } catch { return 5 }
}

export const saveDailyLimit = (value: number | null): void => {
  try { window.localStorage.setItem('terramind-daily-limit', value === null ? 'free' : String(value)) } catch { /* Session remains usable. */ }
}

const isProgress = (value: unknown): value is CardProgress => {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.countryId === 'string'
    && ['new', 'learning', 'review'].includes(String(item.status))
    && typeof item.consecutiveSuccesses === 'number'
    && typeof item.reviewLevel === 'number'
}

export const loadProgress = (storage: Storage = window.localStorage): CardProgress[] => {
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.every(isProgress) ? parsed : []
  } catch {
    return []
  }
}

export const saveProgress = (progress: CardProgress[], storage: Storage = window.localStorage): void => {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // The app remains usable when browser storage is unavailable.
  }
}

export const resetProgress = (storage: Storage = window.localStorage): void => {
  try {
    storage.removeItem(STORAGE_KEY)
  } catch {
    // The app remains usable when browser storage is unavailable.
  }
}
