import { describe, expect, it } from 'vitest'
import { createCardProgress } from './progress'
import { loadProgress, saveProgress } from './storage'

const createMemoryStorage = (): Storage => {
  const values = new Map<string, string>()
  return {
    get length() { return values.size },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => values.set(key, value),
  }
}

describe('progress storage', () => {
  it('round-trips valid progress', () => {
    const storage = createMemoryStorage()
    const progress = [{ ...createCardProgress('france'), status: 'learning' as const, consecutiveSuccesses: 1 }]

    saveProgress(progress, storage)

    expect(loadProgress(storage)).toEqual(progress)
  })

  it('returns a usable empty state for malformed saved data', () => {
    const storage = createMemoryStorage()
    storage.setItem('terramind-progress-v1', '{broken')

    expect(loadProgress(storage)).toEqual([])
  })
})
