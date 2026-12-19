import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Minus, Plus, Scan } from 'lucide-react'
import world from '@svg-maps/world'
import type { Country } from '../data/countries'
import { letters, pointFor } from '../domain/review-quiz'

const shapes: {id: string; path: string}[] = world.locations

type MapProps = { country: Country } & ({
  pins?: never
  answer?: never
  selected?: never
  choose?: never
} | {
  pins?: Country[]
  answer: string
  selected: string | undefined | null
  choose: (option: string) => void
})

export default function QuizMap({ country, pins, answer, selected, choose }: MapProps) {
  const targets = pins ?? [country]
  const [cx,cy] = pointFor(country)
  const width = pins ? 1140 : 380
  const height = pins ? 760 : 240
  const left = pins ? -65 : Math.max(-24, Math.min(1034 - width, cx - width / 2))
  const top = pins ? -47 : Math.max(-16, Math.min(682 - height, cy - height / 2))
  const result = (index: number) => {
    if (selected === null || index < 0 || !pins) return
    if (letters[index] === answer) return 'correct'
    if (letters[index] === selected) return 'incorrect'
  }
  const label = pins ? '选择地图位置' : choose ? '标记位置' : country.name + '地图位置'
  return <MapViewport key={country.id} initial={{ left, top, width, height }} label={label}
    markers={targets.map((target, i) => ({
      point: pointFor(target), result: result(i),
      pick: pins && selected === null ? () => choose(letters[i]) : undefined,
    }))} multiple={!!pins}>
    {shapes.map(({id,path}) => {
      const code = ['tw','hk','mo'].includes(id) ? 'CN' : id.toUpperCase()
      const index = targets.findIndex(item => item.code === code)
      return <path key={id} d={path} data-marked={index >= 0} data-result={result(index)} />
    })}
  </MapViewport>
}

type View = { left: number; top: number; width: number; height: number }
type Point = { x: number; y: number }
const center = { x: .5, y: .5 }
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))

// Keep the point under the cursor or the pinch midpoint anchored while changing scale.
function move(view: View, factor: number, from = center, to = from): View {
  const ratio = view.height / view.width
  const width = clamp(view.width / factor, 32, Math.max(1140, 760 / ratio))
  const height = width * ratio
  const limit = (value: number, span: number, start: number, end: number) =>
    clamp(value, start - span * .15, end - span * .85)
  return {
    width, height,
    left: limit(view.left + from.x * view.width - to.x * width, width, -65, 1075),
    top: limit(view.top + from.y * view.height - to.y * height, height, -47, 713),
  }
}

function gesture(points: Map<number, Point>, rect: DOMRect) {
  const [a, b = a] = points.values()
  return {
    x: ((a.x + b.x) / 2 - rect.left) / rect.width,
    y: ((a.y + b.y) / 2 - rect.top) / rect.height,
    distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
  }
}

function MapViewport({ initial, label, markers, multiple, children }: {
  initial: View
  label: string
  markers: { point: number[]; result?: string; pick?: () => void }[]
  multiple: boolean
  children: ReactNode
}) {
  const [view, setView] = useState(initial)
  const surface = useRef<HTMLDivElement>(null)
  const pointers = useRef(new Map<number, Point>())
  const start = useRef(center)
  const dragged = useRef(false)
  useEffect(() => {
    const element = surface.current!
    function wheel(event: WheelEvent) {
      event.preventDefault()
      const rect = element.getBoundingClientRect()
      const anchor = { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height }
      const delta = event.deltaY * (event.deltaMode ? 16 : 1)
      setView(v => move(v, Math.exp(-clamp(delta, -200, 200) * .003), anchor))
    }
    element.addEventListener('wheel', wheel, { passive: false })
    return () => element.removeEventListener('wheel', wheel)
  }, [])

  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || pointers.current.size >= 2) return
    const point = { x: e.clientX, y: e.clientY }
    start.current = point
    dragged.current = pointers.current.size > 0
    pointers.current.set(e.pointerId, point)
    const target = e.target instanceof HTMLButtonElement ? e.target : e.currentTarget
    target.setPointerCapture?.(e.pointerId)
  }
  function drag(e: PointerEvent<HTMLDivElement>) {
    const points = pointers.current
    if (!points.has(e.pointerId)) return
    if (!dragged.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) < 5) return
    dragged.current = true
    const rect = e.currentTarget.getBoundingClientRect()
    const before = gesture(points, rect)
    points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const after = gesture(points, rect)
    setView(v => move(v, after.distance / before.distance, before, after))
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId)
  }
  const { left, top, width, height } = view
  return <div className="quiz-map" style={{ aspectRatio: initial.width / initial.height }}>
    <div ref={surface} className="map-surface" onPointerDown={down} onPointerMove={drag}
      onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
      <svg viewBox={[left,top,width,height].join(' ')} aria-label={label} role="img">{children}</svg>
      {markers.map(({point: [x,y], result, pick}, i) => {
        const style = { left: (x-left)/width*100+'%', top: (y-top)/height*100+'%' }
        return multiple ? <button key={i} style={style} disabled={!pick} data-result={result}
          aria-label={'位置 ' + letters[i]} onClick={e => {
            if (!dragged.current || e.detail === 0) pick?.()
          }}>{letters[i]}</button>
          : <span key={i} style={style} aria-hidden="true" />
      })}
    </div>
    <div className="map-zoom">
      <button aria-label="放大地图" onClick={() => setView(v => move(v, 1.6))}><Plus /></button>
      <button aria-label="缩小地图" onClick={() => setView(v => move(v, 1/1.6))}><Minus /></button>
      <button aria-label="复原地图" onClick={() => setView(initial)}><Scan /></button>
    </div>
  </div>
}
