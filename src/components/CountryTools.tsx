import { useFavorites } from './useFavorites'
import { Ellipsis, Star, Redo2, Undo2 } from 'lucide-react'
import { useState } from 'react'
import type { Country } from '../data/countries'

export function Favorite({ id, favorites }: { id: string; favorites: ReturnType<typeof useFavorites> }) {
  const active = favorites.ids.has(id)
  const label = active ? '取消收藏' : '收藏国家'
  return <button className="country-tool" aria-label={label} title={label} aria-pressed={active} onClick={() => favorites.toggle(id)}>
    <Star size={21} fill={active ? '#f8bd37' : 'none'} stroke={active ? '#bb7911' : 'currentColor'} />
  </button>
}

type Props = {
  country?: Country
  lookingBack: boolean
  toggle?: () => void
  familiar?: () => void
}

export function CountryTools({ country, lookingBack, toggle, familiar }: Props) {
  const favorites = useFavorites()
  const [open, setOpen] = useState(false)
  const params = new URLSearchParams({
    title: '国家资料纠错 · ' + country?.name,
    body: '国家或地区：' + country?.name + '\n错误信息：\n建议更正为：\n参考来源：',
  })
  return <div className="country-tools" onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
    <button className="country-tool" disabled={!toggle} aria-label={lookingBack ? '返回当前题' : '返回上一题'}
      title={lookingBack ? '返回当前题' : '回看上一题'} onClick={() => { setOpen(false); toggle?.() }}>
      {lookingBack ? <Redo2 size={22} /> : <Undo2 size={22} />}
    </button>
    {country && <>
      <Favorite id={country.id} favorites={favorites} />
      <button className="country-tool" disabled={!familiar} aria-label="已熟悉，直接完成学习" title="直接完成三次学习" onClick={familiar}>
        <span className="text-lg font-bold underline decoration-2 underline-offset-4">熟</span>
      </button>
      <button className="country-tool" aria-expanded={open} aria-label="更多" title="更多" onClick={() => setOpen(!open)}><Ellipsis size={22} /></button>
      {open && <a className="absolute right-0 top-full rounded-xl bg-white px-4 py-3 text-sm whitespace-nowrap shadow-lg"
        href={'https://github.com/1551156271-coder/TerraMind/issues/new?' + params}
        target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>报告国家信息错误 ↗<small className="block text-gray-500">前往 GitHub 公开提交</small></a>}
    </>}
  </div>
}
