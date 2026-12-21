import { useFavorites } from './useFavorites'
import { Favorite } from './CountryTools'
import { ChevronLeft, Earth, MapPin, Search, Sparkles } from 'lucide-react'
import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import { countries, type Country } from '../data/countries'
import { localFlag } from '../data/flags'
import { isCountryMastered, KNOWLEDGE_KEYS, type KnowledgeProgress } from '../domain/knowledge'
import type { CardProgress } from '../domain/progress'
import { canQuiz } from '../domain/quiz'
import { StatusFilter } from './StatusFilter'
import './atlas.css'

const WorldMap = lazy(() => import('./WorldMap'))
const regions = ['全部', '亚洲', '欧洲', '非洲', '北美洲', '南美洲', '大洋洲']
const ordered = [...countries].sort((a,b) => a.name.localeCompare(b.name, 'zh-CN'))

function Details({ country, card, points, onMap }: {
  country: Country
  card: CardProgress
  points: KnowledgeProgress[]
  onMap: () => void
}) {
  const correct = points.reduce((sum,p) => sum + p.correctCount, 0)
  const answered = points.reduce((sum,p) => sum + p.incorrectCount, correct)
  const facts = [['首都', country.capital], ['语言', country.language], ['地理位置', country.region], ['人口量级', country.population]]
  const history = [
    ['首次学习', card.introducedDate ?? (card.status === 'new' ? '尚未学习' : '暂无记录')],
    ['完成学习', card.learningCompletedDate ?? '—'],
    ['累计复习答题', answered + ' 题'],
    ['答对', correct + ' 题'],
    ['下次复习', card.nextReviewDate ?? '尚未安排'],
  ]
  return <article className="atlas-details">
    <img src={localFlag(country)} alt={country.name + '国旗'} />
    <h2>{country.name}</h2>
    {country.name !== country.officialName && <p>{country.officialName}</p>}
    <dl className="grid grid-cols-2 gap-3 text-left">
      {facts.map(([key,value]) => <div key={key}><dt className="flex items-center justify-between gap-1">
          {key}
          {key === '地理位置' && <button className="atlas-locate" onClick={onMap}>
            <MapPin size={14} aria-hidden="true" />看地图
          </button>}
        </dt>
        <dd>{value}</dd>
      </div>)}
    </dl>
    <p>{country.location}</p>
    <section>
      <h3>学习记录</h3>
      <dl>{history.map(([key,value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
    </section>
    <a href={country.sourceUrl} target="_blank" rel="noreferrer" className="inline-block mt-5 text-sm text-forest underline underline-offset-4">
      外交部资料 · {country.sourceDate}
    </a>
  </article>
}

const fullView = { scale: 1, positionX: 0, positionY: 0 }
type Page = {
  scrollY: number
} & (
  | { kind: 'details'; country: Country }
  | { kind: 'atlas'; map: boolean; focus?: Country; destination?: Country; view: typeof fullView; mapQuery: string }
)

function atlasPage(destination?: Country): Page {
  return {
    kind: 'atlas', map: !!destination, focus: destination, destination,
    view: fullView, scrollY: 0, mapQuery: '',
  }
}

export function Atlas({ entries, knowledge, onBack }: {
  entries: CardProgress[]; knowledge: KnowledgeProgress[]; onBack: () => void
}) {
  const [stack, setStack] = useState<Page[]>(() => [atlasPage()])
  const page = stack[stack.length - 1]
  const previous = stack.at(-2)
  const selected = page.kind === 'details' ? page.country : undefined
  const map = page.kind === 'atlas' && page.map
  const [region, changeRegion] = useState('全部')
  const favorites = useFavorites()
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [status, changeStatus] = useState('全部状态')
  const [query, search] = useState('')
  const view = useRef(fullView)
  const mapState = useRef<{ focus?: Country; mapQuery: string }>({ mapQuery: '' })

  // Snapshot the live map only on navigation, not on every frame of a gesture.
  function snapshot(): Page {
    const scrollY = window.scrollY
    if (page.kind === 'details') return { ...page, scrollY }
    if (!page.map) return { ...page, scrollY }
    return { ...page, ...mapState.current, scrollY, destination: undefined, view: { ...view.current } }
  }

  function push(next: Page) {
    setStack([...stack.slice(0, -1), snapshot(), next])
  }

  function goBack() {
    if (stack.length === 1) onBack()
    else setStack(stack.slice(0, -1))
  }

  function open(country: Country) {
    if (previous?.kind === 'details' && previous.country.id === country.id) {
      goBack()
      return
    }
    push({ kind: 'details', country, scrollY: 0 })
  }

  function switchTab(nextMap: boolean) {
    if (map === nextMap) return
    const current = snapshot()
    if (current.kind === 'atlas') {
      setStack([...stack.slice(0, -1), { ...current, map: nextMap }])
    }
  }

  useLayoutEffect(() => {
    view.current = page.kind === 'atlas' ? page.view : fullView
    document.documentElement.scrollTo?.({ top: page.scrollY, behavior: 'instant' })
  }, [page])

  const cards = new Map(entries.map(c => [c.countryId, c]))
  const points = knowledge.filter(p => p.countryId === selected?.id)
  const lit = entries.filter(c => c.status === 'review')
  const mastered = new Set(ordered.filter(c => cards.get(c.id)?.status === 'review' &&
    isCountryMastered(knowledge.filter(p => p.countryId === c.id), KNOWLEDGE_KEYS.filter(k => canQuiz(c,k)))))
  const visible = ordered.filter(c => {
    if (onlyFavorites && !favorites.ids.has(c.id)) return false
    const learned = cards.get(c.id)?.status === 'review'
    return (region === '全部' || c.continent === region) &&
      (status === '全部状态' || (status === '掌握牢固' ? mastered.has(c) : learned === (status === '已点亮'))) &&
      [c.name,c.officialName,c.code].some(text => text.includes(query.trim().toUpperCase()))
  })
  return <main className="atlas">
    <header className="study-plan-header">
      <button data-edge-back className="plan-back" aria-label={previous?.kind === 'details' ? '返回国家详情' : previous ? '返回学习图鉴' : '返回主页'} onClick={goBack}><ChevronLeft /></button>
      <h1>{selected ? '国家详情' : '学习图鉴'}</h1>
      {selected && <Favorite id={selected.id} favorites={favorites} />}
    </header>
    {selected ? <Details country={selected} card={cards.get(selected.id)!} points={points} onMap={() => push(atlasPage(selected))} /> : <>
      <section className="atlas-progress">
        <Earth aria-hidden="true" size={170} strokeWidth={0.65} />
        <div>已点亮</div>
        <strong>{lit.length}</strong> / {countries.length}
        <span><Sparkles size={15} />掌握牢固 {mastered.size}</span>
        <div className="atlas-track"><div style={{width: (100 * lit.length / countries.length) + '%'}} /></div>
      </section>
      <div className="atlas-switch">
        <button aria-pressed={!map} onClick={() => switchTab(false)}>国家图鉴</button>
        <button aria-pressed={map} onClick={() => switchTab(true)}>世界地图</button>
      </div>
      {map ? <Suspense fallback={<p className="py-12 text-center">正在加载地图…</p>}>
        <WorldMap
          destination={page.destination}
          cards={cards}
          mastered={mastered}
          initialFocus={page.focus}
          initialQuery={page.mapQuery}
          initial={page.view}
          onSelectionChange={(focus, mapQuery) => { mapState.current = { focus, mapQuery } }}
          onViewChange={state => { view.current = state }}
          open={open}
        />
      </Suspense> : <>
      <div className="atlas-tools">
        <label><Search size={18} /><input type="search" aria-label="搜索国家或地区" placeholder="搜索国家或地区" value={query} onChange={e => search(e.target.value)} /></label>
        <StatusFilter value={status} onChange={changeStatus} />
        <button className="status-trigger" aria-pressed={onlyFavorites} onClick={() => setOnlyFavorites(!onlyFavorites)}>★ 收藏</button>
      </div>
      <nav aria-label="按大洲筛选">{regions.map(r => <button key={r} aria-pressed={region === r} onClick={() => changeRegion(r)}>{r}</button>)}</nav>
      <div className="atlas-grid">
        {visible.map(c => {
          const state = mastered.has(c) ? '掌握牢固' : cards.get(c.id)?.status === 'review' ? '已点亮' : '未点亮'
          return <button key={c.id} data-state={state} aria-label={c.name + '，' + state} onClick={() => open(c)}>
            <span><img src={localFlag(c)} loading="lazy" alt="" /></span>
            {c.name}
          </button>
        })}
      </div>
      {!visible.length && <p className="py-12 text-center text-sm text-slate-500">{onlyFavorites && !favorites.ids.size ? '等待你的收藏' : '没有符合条件的国家或地区'}</p>}
      </>}
    </>}
  </main>
}

