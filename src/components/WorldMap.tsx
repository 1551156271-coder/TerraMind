import world from '@svg-maps/world'
import { ChevronRight, Info, Minus, Plus, Scan, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { TransformComponent, TransformWrapper, type ReactZoomPanPinchRef } from 'react-zoom-pan-pinch'
import { countries, type Country } from '../data/countries'
import { localFlag } from '../data/flags'
import type { CardProgress } from '../domain/progress'

const byCode = new Map(countries.map(c => [c.code.toLowerCase(), c]))
const chinaRegions: Record<string, string> = {
  tw: '中国台湾',
  hk: '中国香港',
  mo: '中国澳门',
}
const shapes: { id: string; path: string }[] = world.locations
type View = { scale: number; positionX: number; positionY: number }

export default function WorldMap({ destination, cards, mastered, initialFocus, initialQuery, initial, onViewChange, onSelectionChange, open }: {
  destination?: Country
  cards: Map<string, CardProgress>
  mastered: Set<Country>
  initialFocus?: Country
  initialQuery: string
  onSelectionChange: (focus: Country | undefined, query: string) => void
  initial: View
  onViewChange: (view: View) => void
  open: (country: Country) => void
}) {
  const viewport = useRef(initial)
  const [focus, setFocus] = useState(initialFocus)
  const controls = useRef<ReactZoomPanPinchRef>(null)
  const drawing = useRef<SVGSVGElement>(null)
  const dragged = useRef(false)
  const [query, search] = useState(initialQuery)
  useEffect(() => {
    onSelectionChange(focus, query)
  }, [focus, query, onSelectionChange])
  const term = query.trim().toUpperCase()
  const matches = term ? countries.filter(c => c.name.includes(term) || c.officialName.includes(term) || c.code === term)
    .map(c => ({c, label:c.name, code:c.code})) : []
  if (term) for (const [id,label] of Object.entries(chinaRegions)) {
    const c = byCode.get('cn')
    if (c && (label.includes(term.replace(/地区$/, '')) || id.toUpperCase() === term)) matches.push({c,label,code:id.toUpperCase()})
  }
  const status = (c: Country) => mastered.has(c) ? '掌握牢固' : cards.get(c.id)?.status === 'review' ? '已点亮' : '未点亮'
  function zoomToCountry(code: string) {
    const shape = drawing.current?.querySelector<SVGPathElement>('#land-' + code)
    if (!shape || !controls.current) return
    const box = shape.getBoundingClientRect()
    const frame = shape.closest('.world-frame')!.getBoundingClientRect()
    const scale = viewport.current.scale
    const target = Math.min(42, .65 * scale * Math.min(frame.width / box.width, frame.height / box.height))
    void controls.current.zoomToElement(shape.id, Math.max(1, target), 350)
  }

  function locate({c,code}: {c: Country; code: string}) {
    search('')
    setFocus(c)
    zoomToCountry(code)
  }

  useEffect(() => {
    if (!destination) return
    const frame = requestAnimationFrame(() => {
      drawing.current?.closest('.world-frame')?.scrollIntoView?.({block: 'nearest'})
      zoomToCountry(destination.code)
    })
    return () => cancelAnimationFrame(frame)
  }, [destination])

  return <section className="world-panel" aria-label="世界地图">
    <div className="atlas-tools">
      <label><Search size={18}/><input type="search" placeholder="搜索国家或地区定位" aria-label="地图搜索" value={query} onChange={e => search(e.target.value)}
        onKeyDown={e => { if (!e.nativeEvent.isComposing && e.key === 'Enter' && matches[0]) locate(matches[0]) }} /></label>
      {term && <div className="world-results">
        {!matches.length && <p>未找到匹配的国家或地区</p>}
        {matches.map(item => <button key={item.code} onClick={() => locate(item)}>{item.label}</button>)}
      </div>}
    </div>
    <div className="world-frame" onPointerDownCapture={() => { dragged.current = false }}>
      <TransformWrapper ref={controls} initialScale={initial.scale} initialPositionX={initial.positionX}
        initialPositionY={initial.positionY} maxScale={48}
        onTransform={(_, state) => {
          viewport.current = state
          onViewChange(state)
          drawing.current?.setAttribute('stroke-width', String(1.2 / state.scale))
        }}
        onPanning={() => { dragged.current = true }}
        onPinchStart={() => { dragged.current = true }}>
        <TransformComponent wrapperStyle={{ width: '100%', height: '100%' }} contentStyle={{ width: '100%', height: '100%' }}>
          <svg ref={drawing} strokeWidth={1.2 / initial.scale} width="100%" height="100%" viewBox={world.viewBox} aria-label="国家和地区分布">
            {shapes.map(({id,path}) => {
              const c = byCode.get(chinaRegions[id] ? 'cn' : id)
              const label = chinaRegions[id] ?? c?.name
              return c ? <path key={id} id={'land-' + id.toUpperCase()} d={path} data-country={c.code} data-state={status(c)}
                aria-label={label} aria-pressed={focus?.id === c.id} role="button" tabIndex={0}
                onClick={() => { if (!dragged.current) setFocus(c) }}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); locate({c,code:id.toUpperCase()}) } }}>
                <title>{label}</title>
              </path> : <path key={id} d={path} />
            })}
          </svg>
        </TransformComponent>
      </TransformWrapper>
      <button className="world-info" aria-label="底图来源" popoverTarget="map-source"><Info size={16} /></button>
      <div id="map-source" popover="auto">
        <small>底图改编自 <a href="https://mapsvg.com/maps/world">MapSVG</a> · <a href="https://github.com/VictorCazanave/svg-maps">@svg-maps/world</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small>
      </div>
      <div className="world-controls">
        <button aria-label="放大" onClick={() => controls.current?.zoomIn(.55)}><Plus /></button>
        <button aria-label="缩小" onClick={() => controls.current?.zoomOut(.55)}><Minus /></button>
        <button aria-label="恢复全图" onClick={() => { setFocus(undefined); void controls.current?.setTransform(0,0,1) }}><Scan /></button>
      </div>
    </div>
    <div className="world-key"><span>未点亮</span><span>已点亮</span><span>掌握牢固</span></div>
    {focus && <button className="world-selected" onClick={() => open(focus)}>
      <img src={localFlag(focus)} alt="" /><span>{focus.name}<small>{focus.continent} · {status(focus)}</small></span>
      查看详情<ChevronRight size={17} />
    </button>}

  </section>
}
