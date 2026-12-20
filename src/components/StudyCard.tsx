import { RecallHint } from './RecallHint'
import { Check, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Country } from '../data/countries'
import { flagChoices } from '../domain/flag-choices'
import { CountryCard } from './CountryCard'
import { localFlag } from '../data/flags'

type Stage = 'question' | 'highlight' | 'wrong' | 'details'

export function StudyCard({ country, first, successes, onAnswer, onNext, onFamiliar }: {
  country: Country
  first: boolean
  successes: number
  onAnswer: (result: boolean | 'peek') => void
  onFamiliar: () => void
  onNext: () => void
}) {
  const [failed, setFailed] = useState(false)
  const [choices] = useState(() => first || Math.random() < 0.5 ? null : flagChoices(country))
  const [stage, setStage] = useState<Stage>('question')
  const [selected, setSelected] = useState<string>()
  useEffect(() => {
    if (stage !== 'highlight') return
    const timer = window.setTimeout(() => setStage('details'), 560)
    return () => window.clearTimeout(timer)
  }, [stage])

  function recall(known: boolean) {
    setStage('details')
    onAnswer(known)
  }

  function choose(option?: Country) {
    if (stage !== 'question') return
    const result = option ? option.id === country.id : 'peek'
    setSelected(option?.id)
    setStage(result === false ? 'wrong' : 'highlight')
    onAnswer(result)
  }

  if (stage === 'details') return <CountryCard country={country} mode="study" successes={successes} onAdvance={onNext} />

  if (failed) return <article className="study-question">
    <p role="alert">国旗未能加载，本题尚未计分。</p>
    <div className="session-actions"><button onClick={() => setFailed(false)}>重新加载</button></div>
  </article>
  return <article className="study-question review-quiz"
    data-result={stage === 'wrong' ? 'incorrect' : stage === 'highlight' ? 'correct' : undefined}>
    {stage === 'question' && <button className="study-familiar" aria-label="这张卡我已熟悉" title="直接标为已掌握" onClick={onFamiliar}>熟</button>}
    <div className="study-dots" role="img" aria-label={`学习进度：${successes}/3`}>
      {[0, 1, 2].map(i => <span key={i} data-active={i < successes} />)}
    </div>
    <img className="flag" src={localFlag(country)} alt="待辨认的国旗" onError={() => setFailed(true)} />
    <h2>{choices ? '这面国旗属于哪个国家或地区？' : '你认识这面国旗吗？'}</h2>
    {choices ? <>
      <div className="study-options" role="group" aria-label="选择国家">
        {choices.map(option => {
          const result = stage === 'question' ? undefined : option.id === country.id ? 'correct' : option.id === selected ? 'incorrect' : undefined
          return <button key={option.id} className="quiz-option" data-result={result}
            disabled={stage !== 'question'} onClick={() => choose(option)}>
            {option.name}
            <span className="quiz-mark" aria-hidden="true">
              {result === 'correct' && <Check size={19} strokeWidth={2.75} />}
              {result === 'incorrect' && <X size={19} strokeWidth={2.75} />}
            </span>
          </button>
        })}
      </div>
      <div className="session-actions">
        {stage === 'wrong'
          ? <button onClick={() => setStage('details')}>继续</button>
          : <button className="study-miss" disabled={stage !== 'question'} onClick={() => choose()}>看答案</button>}
      </div>
    </> : <>
      <div className="study-hint" aria-live="polite">
        <RecallHint country={country} />
      </div>
      <div className="session-actions">
        <button onClick={() => recall(true)}>认识</button>
        <button className="study-miss" onClick={() => recall(false)}>不认识</button>
      </div>
    </>}
  </article>
}
