import { useState } from 'react'
import type { Country } from '../data/countries'
export function CountryCard({ country, mode, onResult }: { country: Country; mode: 'study' | 'review'; onResult: (remembered: boolean) => void }) {
  const [revealed, setRevealed] = useState(false); const [imageFailed, setImageFailed] = useState(false)
  const finish = (remembered: boolean) => { setRevealed(false); onResult(remembered) }
  return <article className="country-card"><span className="eyebrow">{mode === 'study' ? '学习新卡片' : '到期复习'}</span>{!imageFailed ? <img className="flag" src={country.flagUrl} alt={`${country.name}国旗`} onError={() => setImageFailed(true)} /> : <div className="flag fallback">{country.name} 国旗</div>}<h2>{country.name}</h2>{!revealed ? <button className="primary" onClick={() => setRevealed(true)}>翻开卡片</button> : <div className="facts"><p className="official">{country.officialName}</p><dl><div><dt>首都</dt><dd>{country.capital}</dd></div><div><dt>语言</dt><dd>{country.language}</dd></div><div><dt>地理位置</dt><dd>{country.region}</dd></div><div><dt>人口量级</dt><dd>{country.population}</dd></div></dl><p className="location">{country.location}</p><div className="recall-actions"><button className="soft" onClick={() => finish(false)}>还不熟</button><button className="success" onClick={() => finish(true)}>记住了</button></div></div>}</article>
}
