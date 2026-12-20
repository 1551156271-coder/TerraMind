import { localFlag } from '../data/flags'
import { RecallHint } from './RecallHint'
import { Check, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Country } from '../data/countries'
import { countries } from '../data/countries'
import { quizLabels } from '../domain/quiz'
import type { KnowledgeKey, ReviewAnswer } from '../domain/knowledge'

import { reviewQuiz } from '../domain/review-quiz'
import type { MapMode } from '../domain/review-queue'

const QuizMap = lazy(() => import('./QuizMap'))

export function QuizCard({ country, topic, mapMode, selfCheck, progress, onClose }: {
  country: Country
  topic: KnowledgeKey
  mapMode?: MapMode
  selfCheck: boolean
  progress: string
  onClose: (correct: ReviewAnswer, mistaken?: Country) => void | Promise<void>
}) {
  const [question] = useState(() => reviewQuiz(country, topic, mapMode))
  const [selected, setSelected] = useState<string | null | undefined>(null)
  const [forgotten, setForgotten] = useState(false)
  const [busy, setBusy] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  const pending = useRef(false)
  const peeked = selected === undefined
  const correct = selected === question.answer
  const mistaken = topic === 'flag' && selected && !correct ? countries.find(c => c.name === selected) : undefined
  const advance = async (result: ReviewAnswer) => {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    try { await onClose(result, mistaken) } finally {
      pending.current = false
      setBusy(false)
    }
  }
  const showDetails = correct || peeked
  const [retry, setRetry] = useState(false)
  const openDetails = useEffectEvent(async () => {
    await advance(peeked ? 'peek' : true)
    // A successful save unmounts this question. Allow retry if it stays open.
    setRetry(true)
  })
  useEffect(() => {
    if (!showDetails) return
    const timer = window.setTimeout(() => void openDetails(), 560)
    return () => window.clearTimeout(timer)
  }, [showDetails])

  if (imageFailed) return <article className="country-card review-quiz">
    <p role="alert">国旗未能加载，本题尚未计分。</p>
    <div className="session-actions"><button onClick={() => setImageFailed(false)}>重新加载</button></div>
  </article>
  return <article className="country-card review-quiz" data-result={selected === null ? undefined : peeked ? 'peek' : correct ? 'correct' : 'incorrect'}>
    <span className="eyebrow">复习 · {progress} · {mapMode ? "地图 · " : ""}{quizLabels[topic]}</span>
    <h2 className="mt-5">{selfCheck ? '这是哪个国家或地区？' : question.prompt}</h2>
    <Suspense fallback={<div className="quiz-map grid place-items-center" style={{aspectRatio: 1.5}}>地图加载中…</div>}>
    {mapMode && <QuizMap country={country} pins={question.pins} answer={question.answer} selected={selected} choose={setSelected} />}
    {topic === 'flag' && <img className="flag mx-auto mt-5" src={localFlag(country)} alt="待辨认的国旗" onError={() => setImageFailed(true)} />}
    {selfCheck ? <>
      <div className="study-hint" aria-live="polite">
        {forgotten
          ? <p className="text-center text-2xl font-bold">{question.answer}</p>
          : <RecallHint country={country} />}
      </div>
      <div className="session-actions">
        {forgotten
          ? <button disabled={busy} onClick={() => void advance(false)}>继续</button>
          : <>
            <button disabled={busy} onClick={() => void advance(true)}>认识</button>
            <button className="study-miss" disabled={busy} onClick={() => setForgotten(true)}>不认识</button>
          </>}
      </div>
    </> : <>
    <div className="study-options" data-map={mapMode}>
      {question.options.map((option, index) => {
        const result = selected === null ? undefined : option === question.answer ? 'correct' : option === selected ? 'incorrect' : undefined
        return <button key={option} disabled={selected !== null} className="quiz-option" data-result={result} onClick={() => setSelected(option)}>
          <span>{option}{question.pins && selected !== null && " · " + question.pins[index].name}</span>
          <span className="quiz-mark" aria-hidden="true">
            {result === 'correct' && <Check size={19} strokeWidth={2.75} strokeLinecap="round" strokeLinejoin="round" />}
            {result === 'incorrect' && <X size={19} strokeWidth={2.75} strokeLinecap="round" strokeLinejoin="round" />}
          </span>
        </button>
      })}
    </div>
    <div role="status" className="sr-only">{peeked ? `正确答案为${question.answer}` : selected && (correct ? '回答正确' : `回答错误，正确选项为${question.answer}`)}</div>
    <div className="session-actions">
      {selected === null
        ? <button className="study-miss" onClick={() => setSelected(undefined)}>看答案</button>
        : (!showDetails || retry) && <button disabled={busy} onClick={() => void advance(peeked ? 'peek' : correct)}>{retry ? '重试' : '继续'}</button>}
    </div>
    </>}
    </Suspense>
  </article>
}
