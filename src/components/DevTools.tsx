import { useState } from 'react'
import { ChevronDown, FlaskConical } from 'lucide-react'
import { addDays } from '../domain/calendar'
import { earliest, latest, resetLocalProgress, saveSimulation } from '../domain/simulation'

type Props = {
  day: string
  simulated: boolean
  disabled: boolean
  onChange: (day: string | null) => void
  onReset: () => void
}

export function DevTools({ day, simulated, disabled, onChange, onReset }: Props) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  function change(value: string | null) {
    try {
      saveSimulation(value)
      onChange(value)
      setError('')
    } catch { setError('无法保存测试日期，请检查浏览器存储权限。') }
  }
  async function reset() {
    if (!window.confirm('确认清空本地学习进度、复习记录和学习日历？每日目标会保留。此操作无法撤销。')) return
    setBusy(true)
    try {
      await resetLocalProgress(day)
      onReset()
      setError('')
    } catch { setError('重置失败，请刷新后检查记录。') }
    finally { setBusy(false) }
  }

  return <div className="relative z-20 text-sm" onKeyDown={event => {
    if (event.key === 'Escape') setOpen(false)
  }}>
    <button type="button" aria-expanded={open} aria-label="测试工具" onClick={() => setOpen(!open)}
      className="flex min-h-10 cursor-pointer items-center gap-1 rounded-xl bg-white/70 px-2 font-medium text-forest">
      <FlaskConical size={16} />{simulated ? day : '测试工具'}<ChevronDown size={15} />
    </button>
    {open && <fieldset disabled={disabled || busy}
      className="absolute right-0 top-full mt-2 grid w-[min(19rem,90vw)] min-w-0 gap-3 rounded-2xl bg-white/95 p-4 shadow-lg backdrop-blur-md [&_button]:min-h-10 [&_button]:cursor-pointer [&_button]:rounded-xl disabled:opacity-60">
      <div className="flex items-center justify-between">
        <strong>{simulated ? '模拟日期' : '真实日期'}</strong><time dateTime={day}>{day}</time>
      </div>
      <form className="flex gap-2" onSubmit={event => {
        event.preventDefault()
        change(String(new FormData(event.currentTarget).get('day')))
      }}>
        <input key={day} aria-label="测试日期" type="date" required min={earliest} max={latest}
          name="day" defaultValue={day} className="min-w-0 flex-1 rounded-xl bg-paper px-2" />
        <button className="bg-forest px-4 text-white">跳转</button>
      </form>
      <div className="grid grid-cols-2 gap-2 text-forest">
        <button className="bg-moss/10 disabled:opacity-50" disabled={day >= latest} onClick={() => change(addDays(day, 1))}>下一天</button>
        <button className="bg-moss/10 disabled:opacity-50" disabled={!simulated} onClick={() => change(null)}>恢复真实日期</button>
      </div>
      <button className="bg-red-50 text-red-700" onClick={reset}>重置学习进度</button>
      {error && <p role="alert">{error}</p>}
    </fieldset>}
  </div>
}
