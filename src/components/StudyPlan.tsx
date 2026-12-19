import { useRef, useState } from 'react'
import { ChevronLeft, X, BookOpen, Globe2, RotateCcw, Target, TrendingUp } from 'lucide-react'
import { LearningCalendar } from './LearningCalendar'
import { expectedFinish } from '../domain/calendar'
import watershed from '../assets/terra-watershed.jpg'

type StudyPlanProps = {
  limit: number | null
  completed: number
  total: number
  learned: number
  reviewedToday: number
  due: number
  day: string
  activityDates: string[]
  missedDates: string[]
  onChange: (value: number | null) => void
  onBack: () => void
}

export function StudyPlan({ limit, completed, total, learned, reviewedToday, due, day, activityDates, missedDates, onChange, onBack }: StudyPlanProps) {
  const sheet = useRef<HTMLDialogElement>(null)
  const wheel = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState(limit ?? 5)
  const finish = expectedFinish(day, total - learned, completed, draft)
  const selectGoal = (value: number) => {
    const next = Math.max(1, Math.min(100, value))
    setDraft(next)
    const list = wheel.current
    if (list) list.scrollTop = (next - 1) * (list.firstElementChild?.clientHeight || 44)
  }
  const openGoal = () => {
    sheet.current?.showModal()
    selectGoal(limit ?? 5)
  }
  const save = (value: number | null) => {
    onChange(value)
    sheet.current?.close()
  }
  const stats = [
    { label: '今日新学', value: completed, icon: BookOpen },
    { label: '累计已学', value: learned, icon: TrendingUp },
    { label: '今日已复习', value: reviewedToday, icon: RotateCcw },
    { label: '待复习', value: due, icon: Target },
  ]

  return <section className="study-plan-page">
    <header className="study-plan-header">
      <button className="plan-back" aria-label="返回主页" onClick={onBack}><ChevronLeft /></button>
      <h1>学习计划</h1>
    </header>
      <section aria-labelledby="plan-overview-title">
        <h2 id="plan-overview-title">计划</h2>
        <div className="study-plan-card">
          <div className="study-plan-deck">
            <div className="study-plan-cover">
              <img src={watershed} alt="" />
              <Globe2 size={23} aria-hidden="true" />
            </div>
            <div>
              <h3>世界国家</h3>
              <p>国旗、首都、语言、人口和地理位置</p>
              <p className="study-plan-today">今日已完成 {completed} 张卡片</p>
            </div>
          </div>
          <progress className="terra-plan-progress" aria-label="国家学习总进度" value={learned} max={total} />
          <div className="study-plan-progress-caption"><span>已学习 {learned}</span><span>共 {total} 张卡片</span></div>
          <div className="study-plan-goal">
            <div>
              <p>{limit === null ? '自由学，不设每日计划' : `每日新学 ${limit} 张卡片`}</p>
              {limit !== null && <span>{completed >= limit ? '今日计划已完成' : `今日还需学习 ${limit - completed} 张卡片`}</span>}
            </div>
            <button type="button" onClick={openGoal}>{limit === null ? '制定计划' : '调整计划'}</button>
          </div>
        </div>
      </section>

      <section aria-labelledby="plan-stats-title">
        <h2 id="plan-stats-title">统计</h2>
        <dl className="study-plan-card study-plan-stats">
          {stats.map(({ label, value, icon: Icon }) => <div key={label}>
            <dt><Icon size={17} aria-hidden="true" />{label}</dt>
            <dd>{value} <span>张卡片</span></dd>
          </div>)}
        </dl>
      </section>
      <section aria-labelledby="plan-calendar-title">
        <h2 id="plan-calendar-title">日历</h2>
        <div className="study-plan-card"><LearningCalendar day={day} activityDates={activityDates} missedDates={missedDates} /></div>
      </section>
    <dialog ref={sheet} className="goal-sheet" aria-labelledby="goal-title">
      <header>
        <h2 id="goal-title">制定学习计划</h2>
        <button aria-label="关闭" onClick={() => sheet.current?.close()}><X size={19} /></button>
      </header>
      <div className="goal-panel">
        <h3>每日新学</h3>
        <div className="goal-wheel-frame">
          <div ref={wheel} className="goal-wheel" role="listbox" aria-label="每日新学国家数"
            tabIndex={0} aria-activedescendant={`goal-${draft}`}
            onKeyDown={(event) => {
              const keys: Record<string, number> = { ArrowDown: draft + 1, ArrowUp: draft - 1, Home: 1, End: 100, PageUp: draft - 5, PageDown: draft + 5 }
              if (event.key in keys) {
                event.preventDefault()
                selectGoal(keys[event.key])
              }
            }}
            onScroll={({ currentTarget }) => {
              const height = currentTarget.firstElementChild?.clientHeight || 44
              setDraft(Math.max(1, Math.min(100, Math.round(currentTarget.scrollTop / height) + 1)))
            }}>
            {Array.from({ length: 100 }, (_, index) => index + 1).map(value =>
              <div role="option" key={value} id={`goal-${value}`} aria-selected={draft === value}
                onClick={() => selectGoal(value)}>{value} <small>张卡片</small></div>)}
          </div>
        </div>
        <p aria-live="polite">{finish ? `预计 ${finish} 学完` : '已学完全部卡片'}</p>
      </div>
      <button className="goal-confirm" onClick={() => save(draft)}>确认</button>
      <button className="goal-free" onClick={() => save(null)}>不设计划，我要自由学</button>
    </dialog>
  </section>
}

