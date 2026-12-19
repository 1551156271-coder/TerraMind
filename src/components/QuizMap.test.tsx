import QuizMap from './QuizMap'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { countries } from '../data/countries'
import { QuizCard } from './QuizCard'

it('accepts a map pin, reveals its name and prevents a second selection', async () => {
  const user = userEvent.setup()
  const save = vi.fn()
  render(<QuizCard country={countries[0]} topic="region" mapMode="locate" selfCheck={false}
    progress="1/1" onClose={save} />)
  const pin = await screen.findByLabelText('位置 A', {}, { timeout: 3000 })
  await user.click(pin)
  expect(pin).toBeDisabled()
  expect(screen.getByText(/A · /)).toBeInTheDocument()
  expect(screen.getByText(/· 法国/)).toBeInTheDocument()
  const correct = pin.getAttribute('data-result') === 'correct'
  if (!correct) await user.click(screen.getByText('继续'))
  await vi.waitFor(() => expect(save).toHaveBeenCalledWith(correct, undefined))
  expect(save).toHaveBeenCalledTimes(1)
})

it('zooms and pans the land without selecting a country or scaling pin buttons', async () => {
  const user = userEvent.setup()
  const choose = vi.fn()
  render(<QuizMap country={countries[0]} pins={countries.slice(0,4)} selected={null} answer="A" choose={choose} />)
  const map = screen.getByLabelText('选择地图位置')
  const surface = map.parentElement!
  vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue(new DOMRect(0,0,450,300))
  const pin = screen.getByLabelText('位置 A')
  const start = pin.style.left
  const initial = map.getAttribute('viewBox')
  fireEvent.click(map.querySelector('[data-marked=true]')!)
  await user.click(screen.getByLabelText('放大地图'))
  expect(map.getAttribute('viewBox')).not.toEqual(initial)
  expect(pin.style.left).not.toBe(start)
  expect(pin.style.transform).toBe('')
  const zoomed = pin.style.left
  await user.pointer([
    { keys: '[MouseLeft>]', target: pin, coords: { x: 200, y: 100 } },
    { target: pin, coords: { x: 245, y: 100 } },
    { keys: '[/MouseLeft]', target: pin },
  ])
  expect(parseFloat(pin.style.left) - parseFloat(zoomed)).toBeCloseTo(10)
  expect(choose).not.toHaveBeenCalled()
  await user.click(screen.getByLabelText('复原地图'))
  expect(map.getAttribute('viewBox')).toBe(initial)
  expect(pin.style.left).toBe(start)
  await user.click(pin)
  expect(choose).toHaveBeenCalledWith('A')
})

it('zooms the study map by pinch and wheel and restores its country view', async () => {
  const user = userEvent.setup()
  render(<QuizMap country={countries[0]} />)
  const map = screen.getByLabelText(countries[0].name + '地图位置')
  const surface = map.parentElement!
  vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue(new DOMRect(0,0,380,240))
  const width = () => Number(map.getAttribute('viewBox')!.split(' ')[2])
  await user.pointer([
    { keys: '[TouchA>]', target: surface, coords: { x: 100, y: 100 } },
    { keys: '[TouchB>]', target: surface, coords: { x: 200, y: 100 } },
    { pointerName: 'TouchB', target: surface, coords: { x: 300, y: 100 } },
    { keys: '[/TouchB][/TouchA]' },
  ])
  expect(width()).toBeCloseTo(190)
  fireEvent.wheel(surface, { deltaY: 100, clientX: 120, clientY: 120 })
  expect(width()).toBeGreaterThan(190)
  await user.click(screen.getByLabelText('复原地图'))
  expect(width()).toBe(380)
})
