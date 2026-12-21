import { useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { localDate } from '../domain/calendar'

export function LearningCalendar({ day, activityDates, missedDates }: { day: string; activityDates: string[]; missedDates: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [year, month, date] = day.split('-').map(Number)
  const [offset, setOffset] = useState(0)
  const first = new Date(year, month - 1 + offset, 1)
  const firstWeekday = (first.getDay() + 6) % 7
  const daysInMonth = new Date(year, month + offset, 0).getDate()
  const studied = new Set(activityDates.filter((item) => item <= day))
  const missed = new Set(missedDates)
  const cursor = new Date(year, month - 1, date)
  if (!studied.has(day)) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (studied.has(localDate(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }

  const dateLabel = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })
    .format(new Date(year, month - 1, date))
  const weekday = new Date(year, month - 1, date).getDay()
  const week = ['一', '二', '三', '四', '五', '六', '日'].map((label, index) => {
    const value = new Date(year, month - 1, date - (weekday + 6) % 7 + index)
    return { label, key: localDate(value), number: value.getDate() }
  })

  return <div>
    <button className="study-plan-calendar-trigger" aria-label="学习日历" onClick={() => { setOffset(0); dialog.current?.showModal() }}>
      <span className="terra-calendar-icon"><CalendarDays size={25} aria-hidden="true" /></span>
      <span className="terra-calendar-title">学习日历</span>
      <time dateTime={day}>{dateLabel}</time>
    </button>
    <ol className="study-plan-week" aria-label="本周学习记录">
      {week.map((item) => <li key={item.key} aria-current={item.key === day ? 'date' : undefined}>
        <span>周{item.label}</span>
        <strong>{item.key === day ? '今' : item.number}</strong>
        <span className="study-plan-week-dot" data-active={studied.has(item.key)} aria-label={studied.has(item.key) ? '已学习' : '未学习'} role="img" />
      </li>)}
    </ol>
    <dialog ref={dialog} aria-labelledby="learning-calendar-title" className="calendar-page">
      <div className="calendar-content">
        <header className="study-plan-header">
          <button data-edge-back className="plan-back" aria-label="关闭" onClick={() => dialog.current?.close()}><ChevronLeft /></button>
          <h2 id="learning-calendar-title">学习日历</h2>
        </header>
        <div className="month-card">
          <div className="month-heading">
            <button aria-label="上个月" onClick={() => setOffset(offset - 1)}><ChevronLeft size={20} /></button>
            <strong aria-live="polite">{first.getFullYear()}年{first.getMonth() + 1}月</strong>
            <button aria-label="下个月" disabled={offset === 0} onClick={() => setOffset(offset + 1)}><ChevronRight size={20} /></button>
          </div>
          <div className="month-grid">
            {['一', '二', '三', '四', '五', '六', '日'].map(label => <small key={label}>周{label}</small>)}
            {Array.from({ length: firstWeekday }, (_, i) => <span key={i} />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const key = localDate(new Date(year, month - 1 + offset, i + 1))
              const active = studied.has(key)
              const incomplete = key < day && missed.has(key)
              return <span key={key} aria-current={key === day ? 'date' : undefined}
                data-active={active} data-future={key > day}
                aria-label={`${key} ${incomplete ? '计划未完成' : active ? '已学习' : '未学习'}`}>
                {key === day ? '今' : i + 1}{incomplete && <b aria-hidden="true">×</b>}
              </span>
            })}
          </div>
          <dl className="calendar-totals">
            <div><dt>连续学习</dt><dd>{streak} <small>天</small></dd></div>
            <div><dt>累计学习</dt><dd>{studied.size} <small>天</small></dd></div>
          </dl>
        </div>
      </div>
    </dialog>
  </div>
}
