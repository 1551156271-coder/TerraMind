import { useState } from 'react'
import { Check } from 'lucide-react'

export function StudyDots({ points, from: start }: { points: number; from?: number }) {
  const [from] = useState(start ?? points)
  const done = points >= 3
  return <div className="study-dots" role="img" aria-label={`学习进度：${Math.min(3, points)}/3`}
    data-done={done} data-animate={points !== from}>
    {[0, 1, 2].map(i => <span key={i} data-active={i < points}
      data-change={i >= from && i < points ? 'gain' : i >= points && i < from ? 'loss' : undefined} />)}
    {done && <Check size={23} strokeWidth={3.5} aria-hidden="true" />}
  </div>
}
