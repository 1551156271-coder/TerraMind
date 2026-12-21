import { useEffect } from 'react'

const edge = 24
const distance = 64
const interactive = '.world-frame, .quiz-map, .atlas nav, input, textarea, select, [inert]'

function backButton() {
  const scope = document.querySelector('dialog[open]') ?? document.querySelector('main')
  const button = scope?.querySelector<HTMLButtonElement>('button[data-edge-back]')
  if (!button || button.disabled || button.closest('[inert]')) return
  return button
}

export function useEdgeBack(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    let start: { time: number; x: number; y: number; button: HTMLButtonElement } | undefined
    function cancel() { start = undefined }
    function begin(event: TouchEvent) {
      cancel()
      if (event.touches.length !== 1 || event.touches[0].clientX > edge) return
      if (event.target instanceof Element && event.target.closest(interactive)) return
      const button = backButton()
      const { clientX: x, clientY: y } = event.touches[0]
      if (button) start = { time: event.timeStamp, x, y, button }
    }
    function move(event: TouchEvent) {
      if (!start || event.timeStamp < start.time) return
      if (event.touches.length !== 1) return cancel()
      const dx = event.touches[0].clientX - start.x
      const dy = Math.abs(event.touches[0].clientY - start.y)
      // Once the user starts scrolling, do not reinterpret the same touch as back.
      if (dx < -8 || (dy > 10 && dy > dx)) cancel()
    }
    function end(event: TouchEvent) {
      const origin = start
      cancel()
      if (!origin || event.touches.length || event.changedTouches.length !== 1) return
      const dx = event.changedTouches[0].clientX - origin.x
      const dy = Math.abs(event.changedTouches[0].clientY - origin.y)
      if (dx < distance || dx < dy * 2 || origin.button !== backButton()) return
      if (event.cancelable) event.preventDefault()
      origin.button.click()
    }
    const passive = { capture: true, passive: true }
    document.addEventListener('touchstart', begin, passive)
    document.addEventListener('touchmove', move, passive)
    document.addEventListener('touchcancel', cancel, passive)
    document.addEventListener('touchend', end, { capture: true, passive: false })
    return () => {
      document.removeEventListener('touchstart', begin, true)
      document.removeEventListener('touchmove', move, true)
      document.removeEventListener('touchcancel', cancel, true)
      document.removeEventListener('touchend', end, true)
    }
  }, [enabled])
}
