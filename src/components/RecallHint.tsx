import { Lightbulb } from 'lucide-react'
import { useState } from 'react'
import type { Country } from '../data/countries'
export function RecallHint({ country }: { country: Country }) {
  const [shown, setShown] = useState(false)
  return shown ? <p>地理位置 · {country.region}</p>
    : <button type="button" onClick={() => setShown(true)}><Lightbulb size={21} aria-hidden="true" />提示一下</button>
}
