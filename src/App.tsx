import { Atlas } from './components/Atlas'
import { StudyCard } from '@/components/StudyCard'
import { ChevronLeft, ArrowUpRight, BookOpen, BookOpenText, CalendarCheck, Globe2, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { CountryCard } from '@/components/CountryCard'
import { StudyPlan } from '@/components/StudyPlan'
import { HomeFlag } from '@/components/HomeFlag'
import { Button } from '@/components/ui/button'
import { countries, type Country } from '@/data/countries'
import {
  createCardProgress,
  markCardFamiliar,
  recordLearningResult,
  selectDueReviewCards,
  selectStudyCards,
  summarizeProgress,
  type CardProgress,
} from '@/domain/progress'
import { loadDailyLimit, saveDailyLimit, loadProgress, resetProgress } from '@/domain/storage'
import { clearActivityDates, clearMissedDates, loadActivityDates, loadMissedDates, loadTestDate, nextDate, saveActivityDates, saveMissedDates, saveTestDate, TEST_START_DATE } from '@/domain/calendar'
import { database, migrateLegacyProgress } from '@/domain/database'
import { createKnowledgeProgress, recordKnowledgeResult, type KnowledgeProgress, type ReviewAnswer } from '@/domain/knowledge'
import { QuizCard } from '@/components/QuizCard'
import { buildReviewQueue, recordRound, type ScheduledQuestion } from '@/domain/review-queue'

type Screen = 'home' | 'study' | 'review' | 'plan' | 'atlas'

export default function App() {
  const [progress, setProgress] = useState<CardProgress[]>(loadProgress)
  const [screen, setScreen] = useState<Screen>('home')
  const [dailyLimit, setDailyLimit] = useState(loadDailyLimit)
  const [studyHold, setStudyHold] = useState<string | null>(null)
  const [turn, setTurn] = useState(0)
  const [served, setServed] = useState<string[]>([])
  const [day, setDay] = useState(loadTestDate)
  const [activityDates, setActivityDates] = useState(loadActivityDates)
  const [missedDates, setMissedDates] = useState(loadMissedDates)
  const [review, setReview] = useState<ScheduledQuestion[]>([])
  const [reviewIndex, setReviewIndex] = useState(0)
  const [reviewHold, setReviewHold] = useState<{ id: string; mode: 'details' | 'recap'; mistaken?: Country } | null>(null)
  const [knowledge, setKnowledge] = useState<KnowledgeProgress[]>([])
  const [storageError, setStorageError] = useState(false)
  const [savingReview, setSavingReview] = useState(false)
  useEffect(() => {
    const load = async () => {
      try {
        await migrateLegacyProgress(database)
        const [cards, points] = await Promise.all([database.cardProgress.toArray(), database.knowledgeProgress.toArray()])
        setProgress((current) => [...cards.filter((card) => !current.some((item) => item.countryId === card.countryId)), ...current])
        setKnowledge(points)
      } catch { setStorageError(true) }
    }
    void load()
  }, [])
  const byId = useMemo(() => new Map(countries.map((country) => [country.id, country])), [])
  const entries = countries.map(
    (country) => progress.find((item) => item.countryId === country.id) ?? createCardProgress(country.id),
  )
  const summary = summarizeProgress(entries, day)
  const completedToday = entries.filter((entry) => entry.learningCompletedDate === day).length
  const calendarDates = [...activityDates, ...entries.flatMap((entry) => entry.lastStudiedDate ? [entry.lastStudiedDate] : [])]
  const queue = screen === 'study'
    ? selectStudyCards(entries, dailyLimit, day).slice(0, dailyLimit === null ? 5 : undefined).sort((a, b) => served.indexOf(a.countryId) - served.indexOf(b.countryId))
    : selectDueReviewCards(entries, day)
  const question = review[reviewIndex]
  const currentId = screen === 'review' ? reviewHold?.id ?? question?.countryId : studyHold ?? queue[0]?.countryId
  const current = currentId ? byId.get(currentId) : undefined

  const prepareReview = (date: string) => {
    setReview(buildReviewQueue(entries, byId, date))
    setReviewIndex(0)
    setReviewHold(null)
  }

  const lastForCountry = question && !review.slice(reviewIndex + 1).some((item) => item.countryId === question.countryId)

  const saveReviewAnswer = async (correct: ReviewAnswer, mistaken?: Country) => {
    if (!current || !question) return
    const country = current
    setSavingReview(true)
    try {
      const { card, points } = await database.transaction('rw', database.cardProgress, database.knowledgeProgress, async () => {
        const previousCard = await database.cardProgress.get(country.id)
        const records = await database.knowledgeProgress.where('countryId').equals(country.id).toArray()
        if (!previousCard || previousCard.status !== 'review') throw new Error('Missing review card')
        if (previousCard.nextReviewDate && previousCard.nextReviewDate > day) return { card: previousCard, points: records }
        const previous = records.find((point) => point.knowledgeKey === question.topic)
        const updated = recordKnowledgeResult(
          previous ?? createKnowledgeProgress(country.id, question.topic), correct, day,
        )
        const points = [...records.filter((point) => point.id !== updated.id), updated]
        const card = recordRound(previousCard, correct, day, question.round)
        await database.knowledgeProgress.put(updated)
        await database.cardProgress.put(card)
        return { card, points }
      })
      if (!question.selfCheck || correct === false) setReviewHold({ id: country.id, mode: 'details', mistaken })
      else if (lastForCountry) setReviewHold({ id: country.id, mode: 'recap' })
      setReviewIndex((index) => index + 1)
      setProgress((items) => [...items.filter((item) => item.countryId !== country.id), card])
      setKnowledge((items) => [...items.filter((item) => item.countryId !== country.id), ...points])
      const dates = [...new Set([...activityDates, day])]
      setActivityDates(dates)
      saveActivityDates(dates)
      setStorageError(false)
    } catch { setStorageError(true) } finally { setSavingReview(false) }
  }

  const advanceStudy = () => {
    setStudyHold(null)
    setTurn(value => value + 1)
  }

  const recordStudy = (result: boolean | 'peek' | 'familiar') => {
    const old = queue[0]
    if (!old || screen !== 'study' || studyHold) return
    const next = result === 'familiar' ? markCardFamiliar(old, day)
      : result === 'peek' ? { ...old, lastStudiedDate: day }
      : recordLearningResult(old, result, day)
    if (result === 'familiar') advanceStudy()
    else setStudyHold(old.countryId)
    setProgress(items => [...items.filter(item => item.countryId !== next.countryId), next])
    setServed((ids) => [...ids.filter((id) => id !== next.countryId), next.countryId])
    void database.cardProgress.put(next).catch(() => setStorageError(true))
    const dates = [...new Set([...activityDates, day])]
    setActivityDates(dates)
    saveActivityDates(dates)
  }

  const reset = () => {
    if (window.confirm('确定要清除所有本地学习进度吗？')) {
      void database.transaction('rw', database.cardProgress, database.knowledgeProgress, async () => {
        await database.cardProgress.clear()
        await database.knowledgeProgress.clear()
      }).catch(() => setStorageError(true))
      resetProgress()
      setKnowledge([])
      clearActivityDates()
      clearMissedDates()
      setActivityDates([])
      setMissedDates([])
      advanceStudy()
      setDay(TEST_START_DATE)
      saveTestDate(TEST_START_DATE)
      setProgress([])
      setReviewHold(null)
      setReview([])
      setReviewIndex(0)
      setServed([])
      setScreen('home')
    }
  }

  if (screen === 'atlas') return <Atlas entries={entries} knowledge={knowledge} onBack={() => setScreen('home')} />

  return (
    <main id="top" className={screen === 'home' ? 'terra-home text-ink' : screen === 'plan' ? 'min-h-screen bg-paper text-ink' : 'session-screen'}>
      <div className={screen === 'home' ? 'terra-home-shell' : screen === 'plan' ? 'mx-auto w-full max-w-5xl px-4 pb-4 pt-5 sm:px-6 sm:pt-8' : 'session-shell'}>
        {screen !== 'plan' && <header className={screen === 'home' ? 'terra-home-header' : 'session-tools'}>
          {screen === 'home' && <a className="flex items-center gap-2 font-black tracking-tight text-forest" href="#top">
            <span className="grid size-10 place-items-center rounded-full bg-forest text-white" aria-hidden="true">
              <Globe2 className="size-5" />
            </span>
            <h1 className="text-xl">TerraMind</h1>
          </a>}
          <Button className={`px-3 py-2 text-xs sm:text-sm ${screen === 'home' ? 'terra-reset' : ''}`} variant="ghost" disabled={savingReview} onClick={reset}>
            <RotateCcw className="mr-1.5 size-4" aria-hidden="true" />
            重置进度
          </Button>
        </header>}

        {screen === 'plan' ? <StudyPlan
          limit={dailyLimit}
          completed={completedToday}
          total={countries.length}
          learned={entries.filter((entry) => entry.status === 'review').length}
          reviewedToday={new Set(knowledge.filter((point) => point.lastReviewedAt === day && byId.has(point.countryId)).map((point) => point.countryId)).size}
          due={summary.dueCount}
          day={day}
          activityDates={calendarDates}
          missedDates={missedDates}
          onChange={(value) => { setDailyLimit(value); saveDailyLimit(value) }}
          onBack={() => setScreen('home')}
        /> : screen === 'home' ? (
          <>
            <HomeFlag />
            <section className="terra-entry-grid" aria-label="学习入口">
              <button className="terra-entry" onClick={() => { advanceStudy(); setScreen('study') }}>
                <span className="terra-entry-icons" aria-hidden="true"><BookOpen size={20} /><ArrowUpRight size={18} /></span>
                <span className="terra-entry-title">学习新国家</span>
                <span className="terra-entry-count">{dailyLimit === null ? '自由学' : `今日还需学习 ${Math.max(0, dailyLimit - completedToday)} 张卡片`}</span>
              </button>
              <button className="terra-entry" onClick={() => { prepareReview(day); setScreen('review') }}>
                <span className="terra-entry-icons" aria-hidden="true"><RotateCcw size={20} /><ArrowUpRight size={18} /></span>
                <span className="terra-entry-title">复习已学国家</span>
                <span className="terra-entry-count">今日待复习 {summary.dueCount} 张卡片</span>
              </button>
            </section>
            <nav className="terra-module-bar" aria-label="学习模块">
              <button type="button" className="terra-module-button" aria-label="学习图鉴" title="学习图鉴" onClick={() => setScreen('atlas')}>
                <BookOpenText size={25} strokeWidth={1.8} aria-hidden="true" />
              </button>
              <button type="button" className="terra-module-button" aria-label="学习计划" title="学习计划" onClick={() => setScreen('plan')}>
                <CalendarCheck size={25} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </nav>
          </>
        ) : (
          <section className="session-page">
            <div className="session-nav">
            <Button aria-label="返回主页" className="-ml-3" variant="ghost" disabled={savingReview} onClick={() => setScreen('home')}>
              <ChevronLeft size={24} aria-hidden="true" />
            </Button>
            {screen === 'study' && dailyLimit !== null && (
              <p role="status" aria-label="今日学习完成进度" className="text-base font-bold text-forest">
                {completedToday}/{dailyLimit}
              </p>
            )}
            </div>
            {current ? (
              screen === 'review' && question && !reviewHold
                ? <QuizCard key={`${day}:${current.id}:${question.round}`} country={current} topic={question.topic} mapMode={question.mapMode} selfCheck={question.selfCheck} progress={`${reviewIndex + 1}/${review.length}`} onClose={saveReviewAnswer} />
                : screen === 'study'
                  ? <StudyCard key={current.id + ':' + turn} country={current} first={queue[0]?.status === 'new'}
                      successes={entries.find(item => item.countryId === current.id)?.consecutiveSuccesses ?? 0}
                      onAnswer={recordStudy} onNext={advanceStudy} onFamiliar={() => recordStudy('familiar')} />
                  : <CountryCard key={current.id} country={current} mode={reviewHold?.mode ?? 'recap'} mistaken={reviewHold?.mistaken} onAdvance={() => setReviewHold(null)} />
            ) : (
              <section className="empty">
                <span>✦</span>
                <h1>{screen === 'review' ? '今天的复习完成了！' : '今天的新卡片完成了！'}</h1>
                <p>{screen === 'review' ? '保持这份节奏，明天再来看看。' : '连续记对三次后，将安排在明天复习。'}</p>
                <Button onClick={() => setScreen('home')}>回到主页</Button>
              </section>
            )}
          </section>
        )}
        {screen !== 'plan' && <div className={screen === 'home' ? 'terra-test-date' : 'session-date'}>
          <span>测试日期：{day}</span>
          <Button variant="secondary" disabled={savingReview} onClick={() => {
            if (dailyLimit !== null && completedToday < dailyLimit) {
              const missed = [...new Set([...missedDates, day])]
              setMissedDates(missed)
              saveMissedDates(missed)
            }
            const next = nextDate(day)
            advanceStudy()
            setDay(next)
            saveTestDate(next)
            setServed([])
            if (screen === 'review') prepareReview(next)
          }}>下一天</Button>
        </div>}
        {storageError && <p role="alert" className="mt-3 text-center text-sm text-[#b2443e]">学习记录暂时无法保存到此设备。</p>}
      </div>
    </main>
  )
}
