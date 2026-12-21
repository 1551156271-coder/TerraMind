import { useRef, useState } from 'react'
import { ChevronLeft, X, BookOpen, RotateCcw, Target, TrendingUp } from 'lucide-react'
import { LearningCalendar } from './LearningCalendar'
import { expectedFinish } from '../domain/calendar'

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
  const privacy = useRef<HTMLDialogElement>(null)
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
      <button data-edge-back className="plan-back" aria-label="返回主页" onClick={onBack}><ChevronLeft /></button>
      <h1>学习计划</h1>
    </header>
      <section aria-labelledby="plan-overview-title">
        <h2 id="plan-overview-title">计划</h2>
        <div className="study-plan-card">
          <div className="study-plan-deck">
            <h3>世界国家</h3>
            <p>国旗、首都、语言、人口和地理位置</p>
            <p className="study-plan-today">今天新学了 {completed} 个国家</p>
          </div>
          <progress className="terra-plan-progress" aria-label="国家学习总进度" value={learned} max={total} />
          <div className="study-plan-progress-caption"><span>已学 {learned}</span><span>共 {total} 个国家和地区</span></div>
          <div className="study-plan-goal">
            <div>
              <p>{limit === null ? '自由学，不设每日计划' : `每日新学 ${limit} 个国家`}</p>
              {limit !== null && <span>{completed >= limit || learned >= total ? '今日计划已完成' : `今天还需学 ${Math.min(total - learned, limit - completed)} 个`}</span>}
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
            <dd>{value}</dd>
          </div>)}
        </dl>
      </section>
      <section aria-labelledby="plan-calendar-title">
        <h2 id="plan-calendar-title">日历</h2>
        <div className="study-plan-card"><LearningCalendar day={day} activityDates={activityDates} missedDates={missedDates} /></div>
      </section>
      <button className="privacy-link" onClick={() => privacy.current?.showModal()}>隐私政策</button>
      <dialog ref={privacy} aria-labelledby="privacy-heading" className="calendar-page">
        <div className="calendar-content privacy-copy">
          <header className="study-plan-header">
            <button data-edge-back className="plan-back" aria-label="返回学习计划" onClick={() => privacy.current?.close()}><ChevronLeft /></button>
            <h2 id="privacy-heading">隐私政策</h2>
          </header>
          <p>TerraMind 无需注册。学习记录保存在当前设备的浏览器中，应用不会将你的答题记录上传到服务器。</p>
          <h3>本机保存了什么</h3>
          <p>IndexedDB 保存学习进度、各知识点的答题统计、复习轮次和下次复习日期。本地存储记录学习计划和日历。当前会话会记住所选壁纸。应用读取设备日期来安排复习。</p>
          <h3>离线使用和网络请求</h3>
          <p>浏览器可以缓存应用、国旗、地图和国家资料。下载或更新资源时，托管服务可能记录 IP 地址、访问时间和请求路径。主动打开外交部资料等外部链接后，访问由对应网站的隐私政策管理。</p>
          <h3>保留与删除</h3>
          <p>记录不会自动跨设备、浏览器或网址同步。你可以在浏览器的网站设置中清除此站点的数据。清除后学习进度无法恢复。隐私浏览结束或设备存储不足时，浏览器也可能删除数据。</p>
        </div>
      </dialog>
    <dialog ref={sheet} className="goal-sheet" aria-labelledby="goal-title"
      onClick={event => {
        const dialog = event.currentTarget
        if (event.target !== dialog) return
        const { top, bottom, left, right } = dialog.getBoundingClientRect()
        if (event.clientY < top || event.clientY > bottom || event.clientX < left || event.clientX > right) {
          dialog.close()
        }
      }}>
      <header>
        <h2 id="goal-title">制定学习计划</h2>
        <button data-edge-back aria-label="关闭" onClick={() => sheet.current?.close()}><X size={19} /></button>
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
                onClick={() => selectGoal(value)}>{value} <small>个国家</small></div>)}
          </div>
        </div>
        <p aria-live="polite">{finish ? `预计 ${finish} 学完` : '已全部学完'}</p>
      </div>
      <button className="goal-confirm" onClick={() => save(draft)}>确认</button>
      <button className="goal-free" onClick={() => save(null)}>不设计划，我要自由学</button>
    </dialog>
  </section>
}

