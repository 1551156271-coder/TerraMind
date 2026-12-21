import cues from '../data/flag-cues.json'
import { localFlag } from '../data/flags'
import { lazy, Suspense, useState } from 'react'
import type { Country } from '../data/countries'

const LocationMap = lazy(() => import('./QuizMap'))

export function CountryCard({ country, mode, mistaken, successes = 0, onResult, onAdvance, advanceLabel = '下一个' }: {
  country: Country
  mode: 'study' | 'details' | 'review' | 'recap'
  mistaken?: Country
  successes?: number
  onResult?: (remembered: boolean | 'fuzzy') => void
  advanceLabel?: string
  onAdvance?: () => void
}) {
  const [revealedFacts, setRevealedFacts] = useState<string[]>([])
  const [rated, setRated] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  const reviewFacts = [
    { key: 'capital', label: '首都', answer: country.capital },
    { key: 'language', label: '语言', answer: country.language },
    { key: 'region', label: '地理位置', answer: country.region },
    { key: 'population', label: '人口量级', answer: country.population },
  ]
  const rate = (answer: boolean | 'fuzzy') => { setRated(true); onResult?.(answer) }

  return <article className="country-card relative" data-mode={mode}>
    {mode === 'study' ? (
      <div className="study-dots" role="img" aria-label={`学习进度：${Math.min(3, successes)}/3`}>
        {[0, 1, 2].map(index => <span key={index} data-active={index < successes} />)}
      </div>
    ) : <span className="eyebrow">到期复习</span>}
    {!imageFailed
      ? <img className="flag" src={localFlag(country)} alt={`${country.name}国旗`} onError={() => setImageFailed(true)} />
      : <div className="flag fallback" role="img" aria-label={`${country.name}国旗`}>{country.flagEmoji ?? `${country.name} 国旗`}</div>}
    <div className="flex flex-wrap items-center justify-center gap-3">
      <h2>{country.name}</h2>
    </div>
    {mode === 'study' && <p className="official">{country.officialName}</p>}
    {mode === 'review' || mode === 'recap' ? <div className="facts review-facts">
      <dl>
        {reviewFacts.map((fact) => <div key={fact.key}>
          <dt>{fact.label}</dt>
          <dd>{revealedFacts.includes(fact.key) ? fact.answer : <button type="button" className="review-answer-blank" aria-label={`显示${fact.label}答案`} onClick={() => setRevealedFacts((items) => [...items, fact.key])} />}</dd>
        </div>)}
      </dl>
      <div className="session-actions">
        {rated || mode === 'recap' ? <button onClick={onAdvance}>{advanceLabel}</button> : <>
          <button className="study-miss" onClick={() => rate(false)}>忘记</button>
          <button className="study-fuzzy" onClick={() => rate('fuzzy')}>模糊</button>
          <button onClick={() => rate(true)}>认识</button>
        </>}
      </div>
    </div> : <>
      <div className="facts">
        {mode === 'details' && <p className="official">{country.officialName}</p>}
        <dl>
          <div><dt>首都</dt><dd>{country.capital}</dd></div>
          <div><dt>语言</dt><dd>{country.language}</dd></div>
          <div><dt>地理位置</dt><dd>{country.region}</dd></div>
          <div><dt>人口量级</dt><dd>{country.population}</dd></div>
        </dl>
        {mode === 'study' && <div className="study-map">
          <Suspense fallback={<div className="quiz-map" style={{ aspectRatio: '380 / 240' }} />}>
            <LocationMap country={country} />
          </Suspense>
        </div>}
        {mode === 'details' && <p className="location">{country.location}</p>}
        {mode === 'details' && mistaken && <section className="flag-contrast" aria-label="国旗辨析">
          <h3>国旗辨析</h3>
          <div>
            {[country, mistaken].map(item => <figure key={item.code}>
              <figcaption>{item === country ? '正确答案' : '你的选择'}</figcaption>
              <img src={localFlag(item)} alt={item.name + '国旗对照'} />
              <strong>{item.name}</strong>
              <p>{cues[item.code as keyof typeof cues]}</p>
            </figure>)}
          </div>
        </section>}
      </div>
      {onAdvance && <div className="session-actions">
        <button onClick={onAdvance}>{advanceLabel}</button>
      </div>}
    </>}
  </article>
}
