import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'

const options = ['全部状态', '未点亮', '已点亮', '掌握牢固']

export function StatusFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [above, setAbove] = useState(false)

  function show() {
    const box = trigger.current!.getBoundingClientRect()
    setAbove(window.innerHeight - box.bottom < 202 && box.top > 202)
    setExpanded(true)
  }

  function close() {
    setExpanded(false)
    trigger.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (!expanded) return
    root.current?.querySelector<HTMLButtonElement>('[aria-checked=true]')?.focus({ preventScroll: true })
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setExpanded(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [expanded])

  return <div className="status-filter" ref={root}
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false)
    }}
    onKeyDown={event => {
      if (event.key === 'Escape' && expanded) {
        event.preventDefault()
        close()
        return
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      if (!expanded) return show()
      const rows = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role=menuitemradio]'))
      const index = rows.indexOf(document.activeElement as HTMLButtonElement)
      const step = event.key === 'ArrowDown' ? 1 : -1
      const next = (index + step + rows.length) % rows.length
      rows[event.key === 'Home' ? 0 : event.key === 'End' ? rows.length - 1 : next].focus()
    }}>
    <button ref={trigger} className="status-trigger" aria-label="筛选学习状态" aria-description={value}
      aria-haspopup="menu" aria-controls={expanded ? id : undefined} aria-expanded={expanded}
      onClick={() => expanded ? close() : show()}>
      {value}<ChevronDown size={16} aria-hidden="true" />
    </button>
    {expanded && <div id={id} className="status-menu" data-above={above} role="menu" aria-label="学习状态">
      {options.map(option => <button key={option} role="menuitemradio" tabIndex={-1}
        aria-checked={value === option} onClick={() => { onChange(option); close() }}>
        {option}
        {value === option && <Check size={17} strokeWidth={2.5} aria-hidden="true" />}
      </button>)}
    </div>}
  </div>
}
