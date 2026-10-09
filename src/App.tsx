import { useMemo, useState } from 'react'
import { CountryCard } from './components/CountryCard'
import { ProgressSummary } from './components/ProgressSummary'
import { countries } from './data/countries'
import { createCardProgress, recordLearningResult, recordReviewResult, selectDueReviewCards, selectStudyCards, summarizeProgress, type CardProgress } from './domain/progress'
import { loadProgress, resetProgress, saveProgress } from './domain/storage'
type Screen = 'home' | 'study' | 'review'
const dateToday = () => new Date().toISOString().slice(0, 10)
export default function App() {
  const [progress, setProgress] = useState<CardProgress[]>(loadProgress); const [screen, setScreen] = useState<Screen>('home'); const day = dateToday()
  const byId = useMemo(() => new Map(countries.map((country) => [country.id, country])), [])
  const entries = countries.map((country) => progress.find((item) => item.countryId === country.id) ?? createCardProgress(country.id)); const summary = summarizeProgress(entries, day)
  const queue = screen === 'study' ? selectStudyCards(entries) : selectDueReviewCards(entries, day); const current = queue[0] ? byId.get(queue[0].countryId) : undefined
  const result = (remembered: boolean) => { if (!queue[0]) return; const old = progress.find((item) => item.countryId === queue[0].countryId) ?? queue[0]; const next = screen === 'study' ? recordLearningResult(old, remembered, day) : recordReviewResult(old, remembered, day); const all = [...progress.filter((item) => item.countryId !== next.countryId), next]; setProgress(all); saveProgress(all) }
  const reset = () => { if (window.confirm('确定要清除所有本地学习进度吗？')) { resetProgress(); setProgress([]); setScreen('home') } }
  const streak = new Set(entries.map((item) => item.lastStudiedDate).filter(Boolean)).size
  return <main className="app-shell"><header><p className="brand">TerraMind</p><button className="link-button" onClick={reset}>重置进度</button></header>{screen === 'home' ? <><section className="hero"><p className="eyebrow">国家地理，轻松记住</p><h1>每天一点点，认识更大的世界。</h1><p>翻开卡片，告诉自己是否记住；TerraMind 会在合适的时间提醒你复习。</p></section><ProgressSummary {...summary} streak={streak} /><section className="choices"><button className="choice study" onClick={() => setScreen('study')}><span>学习</span><small>认识新国家 · 今日最多 5 张</small></button><button className="choice review" onClick={() => setScreen('review')}><span>复习</span><small>{summary.dueCount ? `有 ${summary.dueCount} 张卡片到期` : '今天暂无到期卡片'}</small></button></section></> : <><button className="back" onClick={() => setScreen('home')}>← 返回主页</button>{current ? <CountryCard key={current.id} country={current} mode={screen} onResult={result} /> : <section className="empty"><span>✦</span><h1>{screen === 'review' ? '今天的复习完成了！' : '今天的新卡片完成了！'}</h1><p>{screen === 'review' ? '保持这份节奏，明天再来看看。' : '明天会有新的国家等你认识。'}</p><button className="primary" onClick={() => setScreen('home')}>回到主页</button></section>}</>}</main>
}
