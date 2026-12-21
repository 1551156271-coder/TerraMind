import { RecallHint } from './RecallHint'
import { Check, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import type { Country } from '../data/countries'
import { studyQuiz, type StudyFormat } from '../domain/study-quiz'
import { StudyDots } from './StudyDots'
import { CountryCard } from './CountryCard'
import { localFlag } from '../data/flags'

const QuizMap = lazy(() => import('./QuizMap'))

type Stage = 'question' | 'highlight' | 'wrong' | 'details'

export function StudyCard({ country, successes, history, onAnswer, onNext }: {
  country: Country
  successes: number
  history?: StudyFormat[]
  onAnswer: (result: boolean | 'peek', kind: StudyFormat) => void
  onNext: () => void
}) {
  const [failed, setFailed] = useState(false)
  const [initial] = useState(successes)
  const [question] = useState(() => studyQuiz(country, initial, history))
  const showFlag = !question || (question.knowledgeKey === 'flag' && !question.flags)
  const [stage, setStage] = useState<Stage>('question')
  const [selected, setSelected] = useState<string | null | undefined>(null)
  useEffect(() => {
    if (stage !== 'highlight') return
    const timer = window.setTimeout(() => setStage('details'), 680)
    return () => window.clearTimeout(timer)
  }, [stage])

  function recall(known: boolean) {
    setStage('details')
    onAnswer(known, 'self')
  }

  function choose(option?: string) {
    if (!question || stage !== 'question') return
    const result = option ? option === question.answer : 'peek'
    setSelected(option)
    setStage(result === false ? 'wrong' : 'highlight')
    onAnswer(result, question.kind)
  }

  if (stage === 'details') return <CountryCard country={country} mode="study" successes={successes} from={!question && initial < successes ? initial : successes} onAdvance={onNext} />

  if (failed) return <article className="study-question">
    <p role="alert">国旗未能加载，本题尚未计分。</p>
    <div className="session-actions"><button onClick={() => setFailed(false)}>重新加载</button></div>
  </article>
  return <article className="study-question review-quiz"
    data-result={stage === 'wrong' ? 'incorrect' : stage === 'highlight' ? 'correct' : undefined}>
    <StudyDots points={successes} from={initial} />
    {showFlag && <img className="flag" src={localFlag(country)} alt="待辨认的国旗" onError={() => setFailed(true)} />}
    <h2>{question?.prompt ?? '你认识这面国旗吗？'}</h2>
    {question ? <>
      {question.mapMode && <Suspense fallback={<div className="quiz-map">地图加载中…</div>}>
        <QuizMap country={country} pins={question.pins} answer={question.answer} selected={selected} choose={choose} />
      </Suspense>}
      <div className="study-options" role="group" data-map={question.mapMode} data-flags={question.flags ? true : undefined}
        aria-label={question.flags ? '选择国旗' : showFlag ? '选择国家' : '选择答案'}>
        {question.options.map((option, index) => {
          const flag = question.flags?.[index]
          const result = stage === 'question' ? undefined : option === question.answer ? 'correct' : option === selected ? 'incorrect' : undefined
          return <button key={option} className="quiz-option" data-result={result}
            disabled={stage !== 'question'} onClick={() => choose(option)}>
            {flag ? <img src={localFlag(flag)} alt={stage === 'question' ? '国旗选项 ' + 'ABCD'[index] : flag.name + '国旗'}
              onError={() => setFailed(true)} /> : <span>{option}{question.pins && stage !== 'question' && ' · ' + question.pins[index].name}</span>}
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
