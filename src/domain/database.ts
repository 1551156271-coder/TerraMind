import Dexie, { type EntityTable } from 'dexie'
import { LEGACY_KNOWLEDGE_KEYS, createKnowledgeProgress, type KnowledgeProgress, type KnowledgeStatus } from './knowledge'
import { createCardProgress, type CardProgress } from './progress'

export interface Setting { key: string; value: string }
export interface LegacyStorage { getItem(key: string): string | null; removeItem(key: string): void }

export class TerraMindDatabase extends Dexie {
  knowledgeProgress!: EntityTable<KnowledgeProgress, 'id'>
  cardProgress!: EntityTable<CardProgress, 'countryId'>
  settings!: EntityTable<Setting, 'key'>

  constructor(name = 'terramind') {
    super(name)
    this.version(1).stores({ knowledgeProgress: 'id, countryId, nextReviewDate, status', settings: 'key' })
    this.version(2).stores({ cardProgress: 'countryId, nextReviewDate, status' })
  }

  async dueKnowledge(date: string): Promise<KnowledgeProgress[]> {
    return this.knowledgeProgress
      .where('nextReviewDate').belowOrEqual(date)
      .filter((item) => item.status === 'review')
      .sortBy('nextReviewDate')
  }
}

export const database = new TerraMindDatabase()

const parseLegacy = (raw: string): Array<{ countryId: string; status?: KnowledgeStatus; reviewLevel?: number; successfulReviews?: number; lastStudiedDate?: string | null; nextReviewDate?: string | null }> => {
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((item): item is { countryId: string; status?: KnowledgeStatus; reviewLevel?: number; successfulReviews?: number; lastStudiedDate?: string | null; nextReviewDate?: string | null } => Boolean(item) && typeof item === 'object' && typeof (item as { countryId?: unknown }).countryId === 'string') : []
  } catch { return [] }
}

export const migrateLegacyProgress = async (db: TerraMindDatabase, storage: LegacyStorage = window.localStorage) => {
  const raw = storage.getItem('terramind-progress-v1')
  if (!raw) return
  const legacy = parseLegacy(raw)
  const cards: CardProgress[] = legacy.map((item) => ({
    ...createCardProgress(item.countryId),
    ...item,
    status: item.status ?? 'learning',
    consecutiveSuccesses: item.status === 'review' ? 3 : 0,
    reviewLevel: item.reviewLevel ?? 0,
    successfulReviews: item.successfulReviews ?? 0,
    lastStudiedDate: item.lastStudiedDate ?? null,
    nextReviewDate: item.nextReviewDate ?? null,
  }))
  const records = legacy.flatMap((item) => LEGACY_KNOWLEDGE_KEYS.map((knowledgeKey) => ({
    ...createKnowledgeProgress(item.countryId, knowledgeKey),
    status: item.status === 'new' ? 'new' : 'review' as KnowledgeStatus,
    reviewLevel: Math.max(0, Math.min(item.reviewLevel ?? 0, 5)),
    correctCount: item.successfulReviews ?? 0,
    firstStudiedAt: item.lastStudiedDate ?? null,
    lastReviewedAt: item.lastStudiedDate ?? null,
    nextReviewDate: item.nextReviewDate ?? null,
  })))
  if (records.length) await db.transaction('rw', db.cardProgress, db.knowledgeProgress, async () => {
    for (const card of cards) if (!await db.cardProgress.get(card.countryId)) await db.cardProgress.put(card)
    for (const record of records) if (!await db.knowledgeProgress.get(record.id)) await db.knowledgeProgress.put(record)
  })
  storage.removeItem('terramind-progress-v1')
}
