import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { TerraMindDatabase, migrateLegacyProgress } from './database'
import { createKnowledgeProgress } from './knowledge'
import { createCardProgress } from './progress'

const makeDatabase = () => new TerraMindDatabase(`terramind-test-${crypto.randomUUID()}`)

describe('knowledge database', () => {
  const databases: TerraMindDatabase[] = []
  afterEach(async () => Promise.all(databases.map(async (db) => db.delete())))

  it('returns due records sorted by next review date', async () => {
    const db = makeDatabase(); databases.push(db)
    await db.knowledgeProgress.bulkPut([
      { ...createKnowledgeProgress('france', 'capital'), status: 'review', nextReviewDate: '2026-11-12' },
      { ...createKnowledgeProgress('japan', 'language'), status: 'review', nextReviewDate: '2026-11-10' },
    ])

    expect((await db.dueKnowledge('2026-11-11')).map((item) => item.id)).toEqual(['japan:language'])
  })

  it('migrates a legacy country record into three knowledge records once', async () => {
    const db = makeDatabase(); databases.push(db)
    const storage = new Map([['terramind-progress-v1', JSON.stringify([{ countryId: 'france', status: 'review', reviewLevel: 3, successfulReviews: 2, lastStudiedDate: '2026-11-01', nextReviewDate: '2026-11-15' }])]])
    const legacyStorage = { getItem: (key: string) => storage.get(key) ?? null, removeItem: (key: string) => storage.delete(key) }

    await migrateLegacyProgress(db, legacyStorage)
    await migrateLegacyProgress(db, legacyStorage)

    expect(await db.knowledgeProgress.where('countryId').equals('france').count()).toBe(3)
    expect(storage.has('terramind-progress-v1')).toBe(false)
    expect(await db.cardProgress.get('france')).toMatchObject({ status: 'review', nextReviewDate: '2026-11-15' })
  })

  it('keeps existing card progress during a repeated migration', async () => {
    const db = makeDatabase(); databases.push(db)
    await db.cardProgress.put({ ...createCardProgress('france'), status: 'review', nextReviewDate: '2026-11-12' })
    const storage = new Map([['terramind-progress-v1', JSON.stringify([{ countryId: 'france', status: 'learning' }])]])
    await migrateLegacyProgress(db, { getItem: key => storage.get(key) ?? null, removeItem: key => storage.delete(key) })
    expect((await db.cardProgress.get('france'))?.nextReviewDate).toBe('2026-11-12')
  })
})
