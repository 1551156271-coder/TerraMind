import { StudyCard } from '@/components/StudyCard'
import { ChevronLeft, BookOpen, BookOpenText, CalendarCheck, Globe2, RotateCcw } from 'lucide-react'
import { lazy, Suspense, useEffect, useEffectEvent, useMemo, useState } from 'react'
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
import { loadDailyLimit, saveDailyLimit } from '@/domain/storage'
import { closePastDays, localDate, loadActivityDates, loadMissedDates, saveActivityDates } from '@/domain/calendar'
import { database, migrateLegacyProgress } from '@/domain/database'
import { createKnowledgeProgress, recordKnowledgeResult, type KnowledgeProgress, type ReviewAnswer } from '@/domain/knowledge'
import { QuizCard } from '@/components/QuizCard'
import { buildReviewQueue, recordRound, type ScheduledQuestion } from '@/domain/review-queue'

const Atlas = lazy(() => import('./components/Atlas').then(module => ({ default: module.Atlas })))

type Screen = 'home' | 'study' | 'review' | 'plan' | 'atlas'

export default function App() {
  const [progress, setProgress] = useState<CardProgress[]>([])
  const [screen, setScreen] = useState<Screen>('home')
  const [dailyLimit, setDailyLimit] = useState(loadDailyLimit)
  const [studyHold, setStudyHold] = useState<string | null>(null)
  const [turn, setTurn] = useState(0)
  const [served, setServed] = useState<string[]>([])
  const [day, setDay] = useState(localDate)
  const [loaded, setLoaded] = useState(false)
  const [activityDates, setActivityDates] = useState(loadActivityDates)
  const [missedDates, setMissedDates] = useState(loadMissedDates)
  const [review, setReview] = useState<ScheduledQuestion[]>([])
  const [reviewIndex, setReviewIndex] = useState(0)
  const [reviewHold, setReviewHold] = useState<{ id: string; mode: 'details' | 'recap'; mistaken?: Country } | null>(null)
  const [knowledge, setKnowledge] = useState<KnowledgeProgress[]>([])
  const [storageError, setStorageError] = useState(false)
  const [retryLoad, setRetryLoad] = useState(0)
  const [unsaved, setUnsaved] = useState<CardProgress | null>(null)
  const [savingStudy, setSavingStudy] = useState(false)
  const [savingReview, setSavingReview] = useState(false)
  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        await migrateLegacyProgress(database)
        const [cards, points] = await Promise.all([database.cardProgress.toArray(), database.knowledgeProgress.toArray()])
        if (!active) return
        setProgress(cards)
        setKnowledge(points)
        setLoaded(true)
      } catch { if (active) setStorageError(true) }
    }
    void load()
    return () => { active = false }
  }, [retryLoad])
  const byId = useMemo(() => new Map(countries.map((country) => [country.id, country])), [])
  const entries = countries.map(
    (country) => progress.find((item) => item.countryId === country.id) ?? createCardProgress(country.id),
  )
  const summary = summarizeProgress(entries, day)
  const completedToday = entries.filter((entry) => entry.learningCompletedDate === day).length
  const remaining = entries.filter(entry => entry.status !== 'review').length
  const studyCount = dailyLimit === null ? remaining : Math.min(remaining, Math.max(0, dailyLimit - completedToday))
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
      setStorageError(!saveActivityDates(dates))
    } catch { setStorageError(true) } finally { setSavingReview(false) }
  }

  const advanceStudy = () => {
    setStudyHold(null)
    setTurn(value => value + 1)
  }

  const persistStudy = async (card: CardProgress) => {
    setSavingStudy(true)
    try {
      await database.cardProgress.put(card)
      setUnsaved(null)
    } catch { setUnsaved(card) }
    finally { setSavingStudy(false) }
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
    void persistStudy(next)
    const dates = [...new Set([...activityDates, day])]
    setActivityDates(dates)
    setStorageError(!saveActivityDates(dates))
  }

  const refreshDay = useEffectEvent(() => {
    const today = localDate()
    if (!loaded || savingReview || savingStudy || unsaved) return
    if (today !== day) {
      advanceStudy()
      setServed([])
      setDay(today)
      if (screen === 'review') prepareReview(today)
    }
    try {
      setMissedDates(closePastDays(today, dailyLimit, progress.map(card => card.learningCompletedDate)))
    } catch { setStorageError(true) }
  })

  useEffect(() => {
    let timer: number
    function sync() {
      window.clearTimeout(timer)
      refreshDay()
      const now = new Date()
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      timer = window.setTimeout(sync, midnight.getTime() - now.getTime() + 50)
    }
    sync()
    window.addEventListener('focus', sync)
    window.addEventListener('pageshow', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', sync)
      window.removeEventListener('pageshow', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [loaded, savingReview, savingStudy, unsaved])

  if (!loaded) return <main className="recovery">
    {storageError ? <>
      <h1>无法读取学习记录</h1>
      <p role="alert">请检查浏览器是否允许本站存储数据。为保护已有进度，暂时停止写入。</p>
      <button onClick={() => { setStorageError(false); setRetryLoad(n => n + 1) }}>重新读取</button>
    </> : <p role="status">正在读取学习记录…</p>}
  </main>
  if (screen === 'atlas') return <Suspense fallback={<p className="p-6 text-forest" role="status">正在打开图鉴…</p>}><Atlas entries={entries} knowledge={knowledge} onBack={() => setScreen('home')} /></Suspense>

  return (
    <main id="top" className={screen === 'home' ? 'terra-home text-ink' : screen === 'plan' ? 'min-h-screen bg-paper text-ink' : 'session-screen'}>
      <div className={screen === 'home' ? 'terra-home-shell' : screen === 'plan' ? 'plan-shell mx-auto w-full max-w-5xl px-4 pb-4 pt-5 sm:px-6 sm:pt-8' : 'session-shell'}>
        {screen === 'home' && <header className="terra-home-header">
          <a className="flex items-center gap-2 font-black tracking-tight text-forest" href="#top">
            <span className="grid size-10 place-items-center rounded-full bg-forest text-white" aria-hidden="true">
              <Globe2 className="size-5" />
            </span>
            <h1 className="text-xl">TerraMind</h1>
          </a>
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
          onChange={(value) => { if (saveDailyLimit(value)) { setDailyLimit(value); setStorageError(false) } else setStorageError(true) }}
          onBack={() => setScreen('home')}
        /> : screen === 'home' ? (
          <>
            <HomeFlag />
            <section className="terra-entry-grid" aria-label="学习入口">
              <button className="terra-entry" aria-label={dailyLimit === null ? `学习，剩余 ${studyCount} 个国家` : `学习，今日还需学习 ${studyCount} 个国家`} onClick={() => { advanceStudy(); setScreen('study') }}>
                <span className="terra-entry-icons" aria-hidden="true"><BookOpen size={20} /></span>
                <span className="terra-entry-title">Learn</span>
                <span className="terra-entry-count">{studyCount}</span>
              </button>
              <button className="terra-entry" aria-label={`复习，今日待复习 ${summary.dueCount} 个国家`} onClick={() => { prepareReview(day); setScreen('review') }}>
                <span className="terra-entry-icons" aria-hidden="true"><RotateCcw size={20} /></span>
                <span className="terra-entry-title">Review</span>
                <span className="terra-entry-count">{summary.dueCount}</span>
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
          <section className="session-page" inert={savingStudy || !!unsaved}>
            <div className="session-nav">
            <Button aria-label="返回主页" className="-ml-3" variant="ghost" disabled={savingReview || savingStudy} onClick={() => setScreen('home')}>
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
                <h1>{screen === 'review' ? '今天的复习完成了！' : '今天的学习完成了！'}</h1>
                <p>{screen === 'review' ? '保持这份节奏，明天再来看看。' : '连续记对三次后，将安排在明天复习。'}</p>
                <Button onClick={() => setScreen('home')}>回到主页</Button>
              </section>
            )}
          </section>
        )}
        {unsaved && <div className="recovery save-failure" role="alertdialog" aria-label="保存失败">
          <h2>本次学习尚未保存</h2>
          <p>请检查设备剩余空间，再重试。关闭页面会丢失这次操作。</p>
          <button disabled={savingStudy} onClick={() => void persistStudy(unsaved)}>重新保存</button>
        </div>}
        {storageError && <p role="alert" className="mt-3 text-center text-sm text-[#b2443e]">部分数据未能保存，请检查存储权限或剩余空间后重试。</p>}
      </div>
    </main>
  )
}
