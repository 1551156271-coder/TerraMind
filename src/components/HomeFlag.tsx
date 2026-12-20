import { useState } from 'react'
import { countries } from '@/data/countries'
import { localFlag } from '@/data/flags'

export function HomeFlag() {
  const [index, setIndex] = useState(() => Math.floor(Math.random() * countries.length))
  const [phase, setPhase] = useState<'idle' | 'out' | 'loading' | 'in'>('idle')
  const [failed, setFailed] = useState(false)
  const country = countries[index]

  function finishAnimation() {
    if (phase !== 'out') {
      setPhase('idle')
      return
    }
    const step = 1 + Math.floor(Math.random() * (countries.length - 1))
    setFailed(false)
    setPhase('loading')
    setIndex((index + step) % countries.length)
  }

  return <div className="terra-flag-area">
    <button type="button" className="terra-flag" onClick={() => { if (phase === 'idle') setPhase('out') }}
      data-phase={phase} onAnimationEnd={finishAnimation}
      aria-label={`${country.name}国旗，点击切换国旗`}>
      {failed ? <span role="img" aria-label="国旗加载失败">点击换一面国旗</span> : <img key={index} src={localFlag(country)} alt={`${country.name}国旗`}
        onLoad={() => { if (phase === 'loading') setPhase('in') }}
        onError={() => {
          setFailed(true)
          setPhase('idle')
        }} />}
      <span className="terra-flag-name">{country.name}</span>
    </button>
  </div>
}
