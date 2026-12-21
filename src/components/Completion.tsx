import { useState, type CSSProperties } from 'react'
import { Globe2, Check, Sparkle } from 'lucide-react'
import './completion.css'

const phrases = ['拿下！', 'easy~', '简简单单', '毫无难度', '我真棒', '好舒服啊']
const colors = ['#168b78', '#eda339', '#e57c68', '#58bba1']

function Fireworks() {
  return <div className="fireworks" aria-hidden="true">
    {[0, 1, 2, 3, 4].map(burst => <div key={burst}>
      {Array.from({ length: 20 }, (_, i) => {
        const angle = i * Math.PI / 10
        const radius = i % 2 ? 43 : 76
        return <i key={i} style={{
          '--x': Math.cos(angle) * radius + 'px',
          '--y': Math.sin(angle) * radius + 'px',
          '--angle': angle + 'rad',
          '--delay': (burst * 210 + i % 3 * 25) + 'ms',
          background: colors[(burst + i) % colors.length],
        } as CSSProperties} />
      })}
    </div>)}
  </div>
}

export function Completion({ review, onHome }: { review: boolean; onHome: () => void }) {
  const [phrase] = useState(() => phrases[Math.floor(Math.random() * phrases.length)])
  return <section className="completion">
    <Fireworks />
    <div className="completion-message">
      <div className="completion-globe" aria-hidden="true">
        <Globe2 size={54} strokeWidth={1.5} />
        <Check size={30} strokeWidth={3} />
        <Sparkle size={20} fill="currentColor" />
        <Sparkle size={12} fill="currentColor" />
      </div>
      <h1>{review ? '今天的复习完成了！' : '今天的学习完成了！'}</h1>
    </div>
    <button aria-label="回到主页" title="回到主页" onClick={onHome}>{phrase}</button>
  </section>
}
